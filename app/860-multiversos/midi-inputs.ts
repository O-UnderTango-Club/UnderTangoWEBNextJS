// Each physical input gets one listener. Opening a port itself fires statechange.
export type MidiInputLike = {
  id: string; name?: string; state?: string; connection?: string;
  open?: () => Promise<unknown>; close?: () => Promise<unknown>;
  onmidimessage: ((event: { data: ArrayLike<number> }) => void) | null;
};
export type MidiDevice = { id: string; name: string; status: "opening" | "open" | "failed"; signal: string };

type Entry = { input: MidiInputLike; device: MidiDevice; lastPaint: number; timeout?: ReturnType<typeof setTimeout> };

// Windows may renumber a USB port between boots. Match these three stage
// devices by their stable names, only if the name is unambiguous.
export function stagePortName(name = "") {
  const clean = name.trim().replace(/\s+/g," ");
  const known = ["W-FADER", "CASIO USB-MIDI", "DJControl Inpulse 200 Mk3"];
  return known.find(n=>n.toLowerCase()===clean.replace(/^\d+-\s*/, "").replace(/\s+\d+$/, "").toLowerCase()) ?? clean;
}

export function monitorMidiInputs(
  publish: (devices: MidiDevice[]) => void,
  handle: (port: MidiInputLike, data: ArrayLike<number>) => void,
  disconnected: (id: string) => void,
) {
  const ports = new Map<string, Entry>();
  const restarting = new Set<MidiInputLike>();
  const notify = () => publish(Array.from(ports.values(), entry => ({...entry.device})));
  function detach(entry: Entry) {
    clearTimeout(entry.timeout);
    ports.delete(entry.input.id);
    entry.input.onmidimessage = null;
    disconnected(entry.input.id);
    void entry.input.close?.().catch(() => {});
  }
  function attach(input: MidiInputLike) {
    const entry: Entry = { input, device: {id: input.id, name: stagePortName(input.name) || "Entrada MIDI", status: "opening", signal: ""}, lastPaint: -Infinity };
    ports.set(input.id,entry);
    const ready = () => {
      if (ports.get(input.id) !== entry) return;
      clearTimeout(entry.timeout);
      input.onmidimessage = ({data}) => {
        if (ports.get(input.id) !== entry || !data.length) return;
        const status = data[0], kind = status >> 4;
        if (status !== 0xf8 && status !== 0xfe && performance.now() - entry.lastPaint > 80) {
          const label = kind === 8 || kind === 9 ? "Nota " + data[1] : kind === 11 ? "CC " + data[1] : kind === 14 ? "Pitch Bend" : "MIDI " + status.toString(16).toUpperCase();
          const signal = label + (kind < 15 ? " · canal " + ((status & 15) + 1) : "")
            + (kind === 11 ? " · " + data[2] + "/127" : "");
          if (signal !== entry.device.signal) {
            entry.device.signal = signal;
            notify();
          }
          entry.lastPaint = performance.now();
        }
        // Show raw data even if an assignment or the synth throws.
        handle(input, data);
      };
      entry.device.status = "open";
      notify();
    };
    if (!input.open) { ready(); return; }
    const failed = () => {
      if (ports.get(input.id) !== entry || entry.device.status !== "opening") return;
      clearTimeout(entry.timeout);
      entry.device.status = "failed";
      notify();
    };
    entry.timeout = setTimeout(failed, 4000);
    try { input.open().then(ready, failed); } catch { failed(); }
  }
  return {
    async reopen(id: string) {
      const entry = ports.get(id);
      if (!entry || restarting.has(entry.input)) return;
      const input = entry.input;
      restarting.add(input);
      clearTimeout(entry.timeout);
      input.onmidimessage = null;
      disconnected(id);
      entry.device.status = "opening";
      entry.device.signal = "";
      notify();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([input.close?.(), new Promise<void>(done => { timer = setTimeout(done, 1800); })]);
      } catch { /* A USB disconnect can finish the close first. */ }
      finally { clearTimeout(timer); restarting.delete(input); }
      if (ports.get(id) === entry && input.state !== "disconnected") { attach(input); notify(); }
    },
    uniqueName(input: MidiInputLike) {
      const name = stagePortName(input.name);
      if (!name) return null;
      for (const entry of ports.values()) if (entry.input !== input && entry.device.name === name) return null;
      return name;
    },
    refresh(inputs: IterableIterator<MidiInputLike>, retry: boolean) {
      const list = Array.from(inputs).filter(p => p.state !== "disconnected");
      let changed = false;
      for (const entry of ports.values()) {
        if (!list.includes(entry.input)) { detach(entry); changed = true; }
      }
      for (const input of list) {
        const entry = ports.get(input.id);
        if (restarting.has(input)) continue;
        const lost = entry?.device.status === "open" && input.connection === "closed";
        if (!entry || lost || (retry && entry.device.status === "failed")) {
          if (entry) {
            clearTimeout(entry.timeout);
            input.onmidimessage = null;
            if (lost) disconnected(input.id);
          }
          attach(input); changed = true;
        }
      }
      if (changed) notify();
    },
    close() { for (const entry of ports.values()) detach(entry); },
  };
}
