import { createMasterFilters, type FilterValues } from "./master-filters";
import { DEFAULT_KICK_VOLUME, kickLevels } from "./electronic-kick";
import { setOutputVolume } from "./output-volume";
import { protectPeaks, SPEAKER_CEILING } from "./peak-protection";

export const DEFAULT_LOOP_VOLUME = 67;
const LOOP_MAX_GAIN = 3;
const LOOP_PEAK = .36;
const HOUSE_CEILING = .92;

export function createPerformanceMix(
  context: BaseAudioContext, filters: FilterValues, masterVolume: number, loopVolume: number,
  kickVolume = DEFAULT_KICK_VOLUME, percussionVolume = 100,
) {
  const input = context.createGain();
  const score = context.createGain();
  const dj = context.createGain();
  const samples = context.createGain();
  const loopLevel = context.createGain();
  loopLevel.gain.value = loopVolume * LOOP_MAX_GAIN / 100;
  const destination = filters.destination ?? 2;
  const filteredSamples = context.createGain(), filteredDj = context.createGain();
  const video = context.createGain();
  video.connect(input);
  const narration = context.createGain();
  input.connect(score);
  filteredSamples.connect(loopLevel);

  const house = context.createGain();
  const live = context.createGain();
  const study=context.createGain();
  const studySamples=context.createGain();
  // Keep the cue fade on studySamples, independent of the operator's level.
  const percussion = context.createGain();
  percussion.gain.value = percussionVolume / 100;
  studySamples.connect(percussion).connect(study);
  narration.connect(study);
  study.connect(live);
  score.connect(live);
  const pulseKick = context.createGain(), leadKick = context.createGain();
  // The two opening membrane patterns keep their original dry routing.
  // The continuous kick and DJ entrance connect directly to their own nodes.
  const membrane = context.createGain();
  membrane.gain.value = percussionVolume / 100;
  membrane.connect(leadKick);
  const levels = kickLevels(kickVolume);
  pulseKick.gain.value = levels.pulse;
  leadKick.gain.value = levels.entrance;
  const djHouse = context.createGain();
  // At the equal-power midpoint, a single deck at full volume plays at unity.
  djHouse.gain.value = Math.SQRT2;
  filteredDj.connect(djHouse).connect(house);
  const synth = context.createGain();
  const synthHouse = context.createGain();
  // The original unity path feeds the monitor and isolated recording taps.
  synth.connect(input);
  synthHouse.gain.value = Math.SQRT2 - 1;
  synth.connect(synthHouse).connect(live);
  const sampleMonitor = protectPeaks(loopLevel, LOOP_PEAK);
  sampleMonitor.connect(live);
  // Leave room above the live instruments for the mastered tracks.
  protectPeaks(live, SPEAKER_CEILING).connect(house);

  // The recorder hears the original sample mix even when the performer rides the house fader.
  const record = context.createGain();
  const recordWithDj = context.createGain();
  score.connect(record);
  filteredSamples.connect(record);
  record.connect(recordWithDj);
  filteredDj.connect(recordWithDj);

  const masters = [house, record, recordWithDj].map(() => {
    const output = context.createGain();
    output.gain.value = masterVolume / 100;
    return output;
  });
  const houseRack = createMasterFilters(house, masters[0], destination === 2 ? filters : {});
  // Feed the house filters with the kick without feeding the recording taps.
  const dryKicks = context.createGain();
  pulseKick.connect(dryKicks);
  leadKick.connect(dryKicks);
  protectPeaks(dryKicks, SPEAKER_CEILING).connect(house);
  const racks = [
    houseRack,
    createMasterFilters(record, masters[1], destination === 2 ? filters : {}, houseRack.reverbImpulse),
    createMasterFilters(recordWithDj, masters[2], destination === 2 ? filters : {}, houseRack.reverbImpulse),
  ];
  const sampleRack = createMasterFilters(samples, filteredSamples, destination === 1 ? filters : {}, houseRack.reverbImpulse);
  const djRack = createMasterFilters(dj, filteredDj, destination === 0 ? filters : {}, houseRack.reverbImpulse);
  const monitor = context.createGain();
  protectPeaks(masters[0], HOUSE_CEILING).connect(monitor);
  const recording = protectPeaks(masters[1], SPEAKER_CEILING);
  const recordingDj = protectPeaks(masters[2], SPEAKER_CEILING);
  monitor.connect(context.destination);
  return {
    input, video, narration, score, study, studySamples, synth, dj, samples, sampleEnvelope: filteredSamples, sampleMonitor, monitor, recording, recordingDj, pulseKick, leadKick,
    percussion, membrane,
    setPercussionVolume(volume: number) {
      setOutputVolume(percussion, volume);
      setOutputVolume(membrane, volume);
    },
    setMasterVolume(volume: number) {
      for (const output of masters) setOutputVolume(output, volume);
    },
    setVideoVolume(volume: number) {
      setOutputVolume(video, volume);
      setOutputVolume(narration, volume * .5);
    },
    setLoopVolume(volume: number) {
      setOutputVolume(loopLevel, volume * LOOP_MAX_GAIN);
    },
    setKickVolume(volume: number) {
      const levels = kickLevels(volume);
      setOutputVolume(pulseKick, levels.pulse * 100);
      setOutputVolume(leadKick, levels.entrance * 100);
    },
    setFilters(values: FilterValues) {
      const target = values.destination ?? 2;
      for (const rack of racks) rack.apply(target === 2 ? values : {});
      sampleRack.apply(target === 1 ? values : {});
      djRack.apply(target === 0 ? values : {});
    },
    dispose() {
      for (const rack of [...racks, sampleRack, djRack]) rack.dispose();
    },
  };
}
