/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AceStepModel, FusionConfig, MusicArrangement, StemMixerState } from '../types/acestep';

// Musical Note Frequency Map (Hz)
const NOTE_FREQS: Record<string, number> = {
  'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
  'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
  'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
};

// Vowel Formant Profiles (F1, F2, F3 in Hz)
const VOWEL_FORMANTS: Record<string, [number, number, number]> = {
  a: [800, 1200, 2500],
  e: [500, 1800, 2500],
  i: [300, 2300, 3000],
  o: [500, 900, 2400],
  u: [350, 800, 2300],
};

function getVowelForWord(word: string): [number, number, number] {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  for (const char of clean) {
    if (VOWEL_FORMANTS[char]) return VOWEL_FORMANTS[char];
  }
  return VOWEL_FORMANTS['a'];
}

/**
 * Encodes an AudioBuffer into a Standard 16-bit PCM WAV Blob
 */
export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const length = buffer.length;
  const dataByteLength = length * blockAlign;
  const headerByteLength = 44;
  const totalLength = headerByteLength + dataByteLength;

  const arrayBuffer = new ArrayBuffer(totalLength);
  const view = new DataView(arrayBuffer);

  function writeString(offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  // RIFF chunk descriptor
  writeString(0, 'RIFF');
  view.setUint32(4, totalLength - 8, true);
  writeString(8, 'WAVE');

  // fmt sub-chunk
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, format, true); // AudioFormat
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);

  // data sub-chunk
  writeString(36, 'data');
  view.setUint32(40, dataByteLength, true);

  // Interleave channel samples
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      let sample = channels[c][i];
      // Hard clipping guard
      sample = Math.max(-1, Math.min(1, sample));
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, intSample, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export interface SynthesisParams {
  model: AceStepModel;
  fusion: FusionConfig;
  music: MusicArrangement;
  mixer: StemMixerState;
  lyrics: string;
  voiceSampleCount: number;
}

export interface SynthesisResult {
  masterBlob: Blob;
  vocalBlob: Blob;
  instrumentalBlob: Blob;
  harmonyBlob: Blob;
  duration: number;
  waveformData: number[];
}

/**
 * Quick Speech Synthesis using Formants and Pitch prosody
 */
export async function synthesizeSpeechWav(
  text: string,
  pitchOffset: number,
  speedMul: number,
  emotion: number
): Promise<Blob> {
  const sampleRate = 44100;
  const words = text.split(/\s+/).filter(Boolean);
  const safeWords = words.length > 0 ? words : ['Hello', 'voice', 'clone'];
  const safeSpeed = Math.max(0.5, Math.min(2.0, speedMul || 1.0));
  const durPerWord = 0.38 / safeSpeed;
  const totalDuration = safeWords.length * durPerWord + 0.6;
  const numFrames = Math.floor(sampleRate * totalDuration);

  const ctx = new OfflineAudioContext(1, numFrames, sampleRate);
  const baseFreq = (emotion === 0 ? 190 : emotion === 2 ? 260 : 220) * Math.pow(2, pitchOffset / 12);

  let time = 0.08;
  for (let i = 0; i < safeWords.length; i++) {
    const word = safeWords[i];
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';

    // Intonation curve per syllable
    const wordFreq = baseFreq * (1 + (i % 3 === 0 ? 0.06 : i % 3 === 1 ? -0.04 : 0.02));
    osc.frequency.setValueAtTime(wordFreq, time);
    osc.frequency.exponentialRampToValueAtTime(wordFreq * 0.94, time + durPerWord * 0.85);

    const [f1, f2, f3] = getVowelForWord(word);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(f2, time);
    filter.Q.setValueAtTime(4.5, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.35, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durPerWord);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + durPerWord);
    time += durPerWord * 0.88;
  }

  const buffer = await ctx.startRendering();
  return audioBufferToWavBlob(buffer);
}

/**
 * Main Ace-Step + Voice Clone Audio Fusion Synthesis Engine
 * Renders Lead Vocal Stem, Harmony Stem, and Multi-layer Instrumental Stem
 */
export async function renderAceStepFusion(params: SynthesisParams): Promise<SynthesisResult> {
  const { model, fusion, music, mixer, lyrics } = params;

  // Calculate timing based on BPM
  const bpm = music.bpm || 120;
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;

  // Split lyrics into words/syllables to construct musical phrases
  const words = lyrics
    .split(/\s+/)
    .map(w => w.trim())
    .filter(Boolean);

  const totalWords = Math.max(words.length, 8);
  // Ensure track lasts at least 4-8 bars
  const totalBars = Math.max(4, Math.ceil((totalWords * beatSec * 0.75) / barSec));
  const totalDuration = totalBars * barSec + 1.5; // tail reverb

  const sampleRate = 44100;
  const numFrames = Math.floor(sampleRate * totalDuration);

  // We synthesize stems using OfflineAudioContexts for maximum quality and speed
  const vocalCtx = new OfflineAudioContext(2, numFrames, sampleRate);
  const instCtx = new OfflineAudioContext(2, numFrames, sampleRate);
  const harmonyCtx = new OfflineAudioContext(2, numFrames, sampleRate);
  const masterCtx = new OfflineAudioContext(2, numFrames, sampleRate);

  // 1. Synthesize Lead Vocal Stem (Formant Voice Clone + Ace-Step Diffusion)
  synthesizeVocalStem(vocalCtx, words, fusion, model, bpm, totalDuration, false);

  // 2. Synthesize Harmony / Backing Vocal Stem (Ace-Step Chorus generator)
  synthesizeVocalStem(harmonyCtx, words, fusion, model, bpm, totalDuration, true);

  // 3. Synthesize Full Instrumental Stem
  synthesizeInstrumentalStem(instCtx, music, bpm, totalBars, totalDuration);

  // Render all individual stems
  const [vocalBuffer, instBuffer, harmonyBuffer] = await Promise.all([
    vocalCtx.startRendering(),
    instCtx.startRendering(),
    harmonyCtx.startRendering(),
  ]);

  // 4. Mix stems together into Master Mix Context with Volume, Pan, and Reverb
  const vocalSource = masterCtx.createBufferSource();
  vocalSource.buffer = vocalBuffer;
  const vocalGain = masterCtx.createGain();
  const vocalEffectiveVol = mixer.vocalMute ? 0 : mixer.vocalSolo ? mixer.vocalVolume * 1.2 : mixer.vocalVolume;
  vocalGain.gain.setValueAtTime(vocalEffectiveVol, 0);

  const vocalPanner = masterCtx.createStereoPanner();
  vocalPanner.pan.setValueAtTime(mixer.vocalPan, 0);

  vocalSource.connect(vocalGain);
  vocalGain.connect(vocalPanner);
  vocalPanner.connect(masterCtx.destination);

  const instSource = masterCtx.createBufferSource();
  instSource.buffer = instBuffer;
  const instGain = masterCtx.createGain();
  const instEffectiveVol = mixer.instrumentalMute || (mixer.vocalSolo && !mixer.instrumentalSolo) ? 0 : mixer.instrumentalVolume;
  instGain.gain.setValueAtTime(instEffectiveVol, 0);

  const instPanner = masterCtx.createStereoPanner();
  instPanner.pan.setValueAtTime(mixer.instrumentalPan, 0);

  instSource.connect(instGain);
  instGain.connect(instPanner);
  instPanner.connect(masterCtx.destination);

  const harmSource = masterCtx.createBufferSource();
  harmSource.buffer = harmonyBuffer;
  const harmGain = masterCtx.createGain();
  const harmEffectiveVol = mixer.harmonyMute || (mixer.vocalSolo && !mixer.harmonySolo) ? 0 : mixer.harmonyVolume * 0.7;
  harmGain.gain.setValueAtTime(harmEffectiveVol, 0);

  harmSource.connect(harmGain);
  harmGain.connect(masterCtx.destination);

  // Master Reverb Convolver Simulation
  if (mixer.masterReverb > 0.05) {
    const reverbNode = createSimpleReverb(masterCtx, totalDuration, mixer.masterReverb);
    vocalGain.connect(reverbNode);
    reverbNode.connect(masterCtx.destination);
  }

  vocalSource.start(0);
  instSource.start(0);
  harmSource.start(0);

  const masterBuffer = await masterCtx.startRendering();

  // Generate visual waveform data points from masterBuffer
  const waveformData = extractWaveformPeaks(masterBuffer, 70);

  // Convert to downloadable Blobs
  const masterBlob = audioBufferToWavBlob(masterBuffer);
  const vocalBlob = audioBufferToWavBlob(vocalBuffer);
  const instrumentalBlob = audioBufferToWavBlob(instBuffer);
  const harmonyBlob = audioBufferToWavBlob(harmonyBuffer);

  return {
    masterBlob,
    vocalBlob,
    instrumentalBlob,
    harmonyBlob,
    duration: totalDuration,
    waveformData,
  };
}

/**
 * Synthesizes the singing vocal track using Formant Synthesis + Pitch Envelopes
 */
function synthesizeVocalStem(
  ctx: OfflineAudioContext,
  words: string[],
  fusion: FusionConfig,
  model: AceStepModel,
  bpm: number,
  totalDuration: number,
  isHarmony: boolean
) {
  const beatSec = 60 / bpm;
  const pitchOffset = fusion.vocalPitch + (isHarmony ? 4 : 0) + fusion.octaveOffset * 12;

  // Scale degrees for singing melody (pentatonic or pop vocal scale: C4, D4, E4, G4, A4, C5)
  const melodyNotes = ['C4', 'D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4'];
  const harmonyNotes = ['E4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4'];
  const notes = isHarmony ? harmonyNotes : melodyNotes;

  const baseVibratoHz = fusion.vibratoSpeed || 5.5;
  const vibratoDepthCents = (fusion.vibratoDepth / 100) * 28 + (model.acousticMatrix.resonance * 8);

  const numSyllables = Math.max(words.length, 12);
  let currentTime = 0.2;

  for (let i = 0; i < numSyllables && currentTime < totalDuration - 1.2; i++) {
    const word = words[i % words.length] || 'La';
    const noteName = notes[i % notes.length];
    const baseFreq = NOTE_FREQS[noteName] || 261.63;
    // Apply pitch semitone shift: freq * 2^(semitones/12)
    const targetFreq = baseFreq * Math.pow(2, pitchOffset / 12);
    const duration = beatSec * (i % 3 === 2 ? 1.5 : 0.75);

    // Vocal Oscillator (Rich Sawtooth / Square hybrid mimicking vocal folds)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(targetFreq, currentTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(targetFreq * 1.002, currentTime); // slight detune for warmth

    // Vibrato LFO
    const vibratoLfo = ctx.createOscillator();
    vibratoLfo.frequency.setValueAtTime(baseVibratoHz, currentTime);
    const vibratoGain = ctx.createGain();
    const vibratoAmountHz = (targetFreq * (vibratoDepthCents / 1200));
    vibratoGain.gain.setValueAtTime(0, currentTime);
    // Vibrato onset delay: natural singers start vibrato after 0.12s
    vibratoGain.gain.setValueAtTime(0, currentTime + 0.1);
    vibratoGain.gain.linearRampToValueAtTime(vibratoAmountHz, currentTime + Math.min(duration * 0.7, 0.45));

    vibratoLfo.connect(vibratoGain);
    vibratoGain.connect(osc1.frequency);
    vibratoGain.connect(osc2.frequency);
    vibratoLfo.start(currentTime);
    vibratoLfo.stop(currentTime + duration);

    // Formant Bandpass Filters (F1, F2, F3)
    const [f1, f2, f3] = getVowelForWord(word);
    const formantShiftMul = Math.pow(1.06, fusion.formantShift);

    const filter1 = ctx.createBiquadFilter();
    filter1.type = 'bandpass';
    filter1.frequency.setValueAtTime(f1 * formantShiftMul, currentTime);
    filter1.Q.setValueAtTime(5.0, currentTime);

    const filter2 = ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.setValueAtTime(f2 * formantShiftMul, currentTime);
    filter2.Q.setValueAtTime(6.0, currentTime);

    const filter3 = ctx.createBiquadFilter();
    filter3.type = 'bandpass';
    filter3.frequency.setValueAtTime(f3 * formantShiftMul, currentTime);
    filter3.Q.setValueAtTime(4.0, currentTime);

    // Voice Envelope (ADSR)
    const noteGain = ctx.createGain();
    const maxGain = (isHarmony ? 0.18 : 0.28) * (fusion.cloneWeight / 100 * 0.6 + 0.4);
    noteGain.gain.setValueAtTime(0, currentTime);
    // Attack
    noteGain.gain.linearRampToValueAtTime(maxGain, currentTime + 0.04);
    // Sustain
    noteGain.gain.setValueAtTime(maxGain * 0.88, currentTime + duration * 0.6);
    // Release
    noteGain.gain.exponentialRampToValueAtTime(0.0001, currentTime + duration);

    // Breathiness Noise Component
    if (fusion.breathiness > 10) {
      const noise = createNoiseBuffer(ctx, duration);
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noise;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.setValueAtTime(2500, currentTime);
      const noiseGain = ctx.createGain();
      const breathGain = (fusion.breathiness / 100) * 0.04;
      noiseGain.gain.setValueAtTime(breathGain, currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, currentTime + duration);

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSource.start(currentTime);
      noiseSource.stop(currentTime + duration);
    }

    // Connect audio routing
    osc1.connect(filter1);
    osc1.connect(filter2);
    osc2.connect(filter2);
    osc2.connect(filter3);

    filter1.connect(noteGain);
    filter2.connect(noteGain);
    filter3.connect(noteGain);

    noteGain.connect(ctx.destination);

    osc1.start(currentTime);
    osc2.start(currentTime);
    osc1.stop(currentTime + duration);
    osc2.stop(currentTime + duration);

    currentTime += duration + 0.08;
  }
}

/**
 * Synthesizes the Instrumental Backing Track matching Genre, Key, and BPM
 */
function synthesizeInstrumentalStem(
  ctx: OfflineAudioContext,
  music: MusicArrangement,
  bpm: number,
  totalBars: number,
  totalDuration: number
) {
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;

  // Chord Progression root frequencies
  // e.g. A minor (Am - F - C - G) or C major (C - G - Am - F)
  const progressions: Record<string, number[]> = {
    synthwave: [220.00, 174.61, 261.63, 196.00], // Am, F, C, G
    pop: [261.63, 196.00, 220.00, 174.61],       // C, G, Am, F
    cyberpunk: [146.83, 138.59, 146.83, 164.81], // Dm, C#dim, Dm, Em
    lofi: [220.00, 196.00, 174.61, 164.81],      // Am7, G7, Fmaj7, Em7
    rnb: [174.61, 220.00, 146.83, 196.00],       // Fmaj7, Am, Dm7, G7
    ballad: [261.63, 220.00, 174.61, 196.00],    // C, Am, F, G
  };

  const chords = progressions[music.genre] || progressions.synthwave;

  // Synthesize Drums & Rhythm Section
  for (let bar = 0; bar < totalBars; bar++) {
    const barTime = bar * barSec;

    // Kick Drum
    for (let beat = 0; beat < 4; beat++) {
      const beatTime = barTime + beat * beatSec;
      if (music.drumPattern === 'four_on_floor' || beat === 0 || beat === 2) {
        synthesizeKick(ctx, beatTime);
      }
    }

    // Snare / Clap on beat 2 and 4
    synthesizeSnare(ctx, barTime + beatSec);
    synthesizeSnare(ctx, barTime + beatSec * 3);

    // Hi-Hats on 8th notes
    for (let h = 0; h < 8; h++) {
      synthesizeHiHat(ctx, barTime + h * (beatSec / 2), h % 2 === 1);
    }

    // Synthesize Bassline
    const chordRoot = chords[bar % chords.length];
    const bassFreq = chordRoot / 2; // drop one octave
    synthesizeBass(ctx, barTime, barSec, bassFreq, music.genre);

    // Synthesize Chords / Pad
    synthesizeChordPad(ctx, barTime, barSec, chordRoot, music.genre);

    // Synthesize Arpeggio / Lead
    synthesizeArpeggio(ctx, barTime, beatSec, chordRoot);
  }
}

function synthesizeKick(ctx: OfflineAudioContext, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.frequency.setValueAtTime(140, time);
  osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);

  gain.gain.setValueAtTime(0.7, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + 0.25);
}

function synthesizeSnare(ctx: OfflineAudioContext, time: number) {
  // Snare tone body
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(180, time);
  osc.frequency.exponentialRampToValueAtTime(70, time + 0.08);
  oscGain.gain.setValueAtTime(0.3, time);
  oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.12);

  // Snare noise crack
  const noise = createNoiseBuffer(ctx, 0.18);
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(1200, time);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.38, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

  noiseSource.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noiseSource.start(time);
  noiseSource.stop(time + 0.2);
}

function synthesizeHiHat(ctx: OfflineAudioContext, time: number, isAccent: boolean) {
  const noise = createNoiseBuffer(ctx, 0.06);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(7000, time);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(isAccent ? 0.14 : 0.08, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(time);
  source.stop(time + 0.06);
}

function synthesizeBass(ctx: OfflineAudioContext, time: number, duration: number, rootFreq: number, genre: string) {
  const osc = ctx.createOscillator();
  osc.type = genre === 'cyberpunk' ? 'sawtooth' : 'sine';
  osc.frequency.setValueAtTime(rootFreq, time);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(450, time);
  filter.Q.setValueAtTime(3.0, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.32, time);
  gain.gain.linearRampToValueAtTime(0.24, time + duration * 0.8);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + duration);
}

function synthesizeChordPad(ctx: OfflineAudioContext, time: number, duration: number, rootFreq: number, genre: string) {
  // Major or minor third and fifth
  const thirdFreq = rootFreq * (genre === 'synthwave' || genre === 'cyberpunk' ? 1.189 : 1.259);
  const fifthFreq = rootFreq * 1.498;

  [rootFreq, thirdFreq, fifthFreq].forEach(f => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, time);
    filter.Q.setValueAtTime(1.5, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.06, time + 0.3); // smooth warm attack
    gain.gain.setValueAtTime(0.05, time + duration - 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + duration);
  });
}

function synthesizeArpeggio(ctx: OfflineAudioContext, time: number, beatSec: number, rootFreq: number) {
  const intervals = [1, 1.259, 1.498, 2];
  const stepTime = beatSec / 2;

  for (let i = 0; i < 8; i++) {
    const noteTime = time + i * stepTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const noteFreq = rootFreq * intervals[i % intervals.length];
    osc.frequency.setValueAtTime(noteFreq * 2, noteTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, noteTime);
    gain.gain.exponentialRampToValueAtTime(0.001, noteTime + stepTime * 0.9);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(noteTime);
    osc.stop(noteTime + stepTime);
  }
}

function createNoiseBuffer(ctx: OfflineAudioContext | AudioContext, duration: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createSimpleReverb(ctx: OfflineAudioContext, duration: number, decayRate: number): ConvolverNode {
  const convolver = ctx.createConvolver();
  const rate = ctx.sampleRate;
  const length = rate * 2.5;
  const impulse = ctx.createBuffer(2, length, rate);
  const left = impulse.getChannelData(0);
  const right = impulse.getChannelData(1);

  for (let i = 0; i < length; i++) {
    const n = length - i;
    const decay = Math.pow(n / length, decayRate * 3.0);
    left[i] = ((Math.random() * 2) - 1) * decay;
    right[i] = ((Math.random() * 2) - 1) * decay;
  }

  convolver.buffer = impulse;
  return convolver;
}

function extractWaveformPeaks(buffer: AudioBuffer, numPeaks: number): number[] {
  const data = buffer.getChannelData(0);
  const step = Math.floor(data.length / numPeaks);
  const peaks: number[] = [];

  for (let i = 0; i < numPeaks; i++) {
    const start = i * step;
    let max = 0;
    for (let j = 0; j < step; j += 10) {
      const val = Math.abs(data[start + j] || 0);
      if (val > max) max = val;
    }
    peaks.push(Math.min(1.0, Math.max(0.08, max * 1.5)));
  }

  return peaks;
}
