import { createMasterFilters, type FilterValues } from "./master-filters";
import { setOutputVolume } from "./output-volume";
import { protectPeaks, SPEAKER_CEILING } from "./peak-protection";

export const DEFAULT_LOOP_VOLUME = 67;
const LOOP_MAX_GAIN = 3;
const LOOP_PEAK = .36;

export function createPerformanceMix(
  context: BaseAudioContext, filters: FilterValues, masterVolume: number, loopVolume: number,
) {
  const input = context.createGain();
  const score = context.createGain();
  const dj = context.createGain();
  const samples = context.createGain();
  const loopLevel = context.createGain();
  loopLevel.gain.value = loopVolume * LOOP_MAX_GAIN / 100;
  input.connect(score);
  samples.connect(loopLevel);

  const house = context.createGain();
  score.connect(house);
  const djHouse = context.createGain();
  djHouse.gain.value = .5;
  dj.connect(djHouse).connect(house);
  const synth = context.createGain();
  const synthHouse = context.createGain();
  // The original unity path feeds the monitor and isolated recording taps.
  synth.connect(input);
  synthHouse.gain.value = Math.SQRT2 - 1;
  synth.connect(synthHouse).connect(house);
  const sampleMonitor = protectPeaks(loopLevel, LOOP_PEAK);
  sampleMonitor.connect(house);

  // The recorder hears the original sample mix even when the performer rides the house fader.
  const record = context.createGain();
  const recordWithDj = context.createGain();
  score.connect(record);
  samples.connect(record);
  record.connect(recordWithDj);
  dj.connect(recordWithDj);

  const masters = [house, record, recordWithDj].map(() => {
    const output = context.createGain();
    output.gain.value = masterVolume / 100;
    return output;
  });
  // Foco keeps a single dry onset even when the performer has echo or reverb on the master.
  const dryKick = context.createGain();
  for (const volume of masters) dryKick.connect(volume);
  const houseRack = createMasterFilters(house, masters[0], filters);
  const racks = [
    houseRack,
    createMasterFilters(record, masters[1], filters, houseRack.reverbImpulse),
    createMasterFilters(recordWithDj, masters[2], filters, houseRack.reverbImpulse),
  ];
  const [monitor, recording, recordingDj] = masters.map(node => protectPeaks(node, SPEAKER_CEILING));
  monitor.connect(context.destination);
  return {
    input, score, synth, dj, samples, sampleMonitor, monitor, recording, recordingDj, dryKick,
    setMasterVolume(volume: number) {
      for (const output of masters) setOutputVolume(output, volume);
    },
    setLoopVolume(volume: number) {
      setOutputVolume(loopLevel, volume * LOOP_MAX_GAIN);
    },
    setFilters(values: FilterValues) {
      for (const rack of racks) rack.apply(values);
    },
    dispose() {
      for (const rack of racks) rack.dispose();
    },
  };
}
