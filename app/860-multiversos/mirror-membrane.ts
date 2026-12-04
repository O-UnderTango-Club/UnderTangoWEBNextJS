import { strikeMembrane } from "./opening-sound";

type Take = { forward: AudioBuffer; buffer: AudioBuffer; peak: number };
type Pair = { strong: Take; soft: Take };
let prepared: Promise<Pair> | undefined;

// Render both velocities through the opening instrument once, outside the live audio graph.
export function prepareMirrorMembranes(): Promise<Pair> {
  if (prepared) return prepared;
  const rate = 44100, frames = Math.round(1.5 * rate);
  const offline = new OfflineAudioContext(2, 2 * frames, rate);
  const bus = offline.createGain();
  bus.connect(offline.destination);
  strikeMembrane(bus, 42, 1, true, 0);
  strikeMembrane(bus, 42, .16, true, frames / rate);
  prepared = offline.startRendering().then(rendered => {
    const reverse = (offset: number): Take => {
      const channels = [rendered.getChannelData(0), rendered.getChannelData(1)];
      let peak = 0, maximum = 0;
      for (let i = 0; i < frames; i++) {
        const level = Math.max(Math.abs(channels[0][offset + i]), Math.abs(channels[1][offset + i]));
        if (level > maximum) { peak = i; maximum = level; }
      }
      const lead = frames - 1 - peak, release = Math.round(.14 * rate);
      const buffer = offline.createBuffer(2, lead + release + 1, rate);
      channels.forEach((channel, index) => {
        const target = buffer.getChannelData(index);
        for (let i = 0; i <= lead; i++) target[i] = channel[offset + frames - 1 - i];
        for (let i = 1; i <= release; i++)
          target[lead + i] = (channel[offset + peak + i] || 0) * (1 - i / release) ** 2;
      });
      const forward = offline.createBuffer(2, frames, rate);
      channels.forEach((channel, index) => forward.copyToChannel(channel.subarray(offset, offset + frames), index));
      return { forward, buffer, peak: lead / rate };
    };
    return { strong: reverse(0), soft: reverse(frames) };
  }).catch(error => { prepared = undefined; throw error; });
  return prepared;
}

export function mirrorPhrase(output: GainNode) {
  let pair: Pair | undefined;
  void prepareMirrorMembranes().then(result => { pair = result; }).catch(() => {});
  const sources = new Set<AudioBufferSourceNode>();
  let last = -1, tempo = 0;
  function stop() {
    for (const source of sources) { source.stop(); source.disconnect(); }
    sources.clear();
  }
  return {
    stop,
    schedule(now: number, origin: number, beat: number) {
      if (!pair) return false;
      if (tempo !== beat) { stop(); last = -1; tempo = beat; }
      // Only queue accents whose reversed tail has entered the current four-beat window.
      const first = 3 + Math.max(0, Math.ceil(((now - origin - .025) / beat - 3) / 4)) * 4;
      for (let pulse = first; pulse <= first + 4; pulse += 4) {
        const at = origin + pulse * beat;
        const take = pulse % 8 === 3 ? pair.strong : pair.soft;
        const start = Math.max(origin, at - take.peak, at - 4 * beat);
        if (pulse <= last || start > now + .04) continue;
        const when = Math.max(now, start);
        const source = output.context.createBufferSource();
        source.buffer = take.buffer;
        source.connect(output);
        source.onended = () => { sources.delete(source); source.disconnect(); };
        sources.add(source);
        source.start(when, Math.max(0, take.peak + when - at));
        last = pulse;
      }
      return true;
    }
  };
}

export async function makeStudyLoops(context: BaseAudioContext, bpm: number) {
  const pair = await prepareMirrorMembranes();
  const rate = pair.strong.buffer.sampleRate, frames = Math.round(8 * 60 / bpm * rate);
  return [false, true].map(reverse => {
    const loop = context.createBuffer(2, frames, rate);
    for (const [take, at] of [[pair.strong, 0], [pair.soft, Math.round(frames / 2)]] as const) {
      const start = at + (reverse ? Math.round(frames * 3 / 8) - Math.round(take.peak * rate) : 0);
      const source = reverse ? take.buffer : take.forward;
      for (let ch = 0; ch < 2; ch++) {
        const data = source.getChannelData(ch), out = loop.getChannelData(ch);
        for (let i = 0; i < data.length; i++) out[(start + frames + i) % frames] += data[i];
      }
    }
    return loop;
  });
}
