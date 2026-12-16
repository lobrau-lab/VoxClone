/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AceStepModel {
  id: string;
  name: string;
  version: string;
  category: 'ultra' | 'pop' | 'cyberpunk' | 'rnb' | 'lofi' | 'rock' | 'custom';
  description: string;
  defaultSteps: number;
  timbreVibrancy: number; // 0 - 100
  formantColor: string;
  recommendedGenres: string[];
  badge: string;
  acousticMatrix: {
    resonance: number;
    airiness: number;
    compression: number;
    glideRate: number;
  };
}

export interface FusionConfig {
  cloneWeight: number; // 0 - 100%
  modelWeight: number; // 0 - 100%
  diffusionSteps: number; // 20, 40, 65, 100
  vocalPitch: number; // -10 to +10 semitones
  vibratoDepth: number; // 0 - 100%
  vibratoSpeed: number; // 3.0 - 8.0 Hz
  breathiness: number; // 0 - 100%
  vocalTension: number; // 0 - 100%
  formantShift: number; // -5 to +5
  octaveOffset: number; // -1, 0, 1
}

export interface MusicArrangement {
  genre: 'synthwave' | 'pop' | 'cyberpunk' | 'lofi' | 'rnb' | 'ballad';
  bpm: number;
  key: string;
  useCustomStem: boolean;
  customStemData?: string | null;
  customStemName?: string | null;
  drumPattern: 'four_on_floor' | 'breakbeat' | 'halftime' | 'chill_boom_bap';
  bassTone: 'analog_saw' | 'sub_808' | 'fm_punch' | 'acoustic_upright';
  leadSynth: 'poly_brass' | 'bell_chime' | 'pluck' | 'dreamy_pad';
}

export interface StemMixerState {
  vocalVolume: number;
  instrumentalVolume: number;
  harmonyVolume: number;
  vocalPan: number;
  instrumentalPan: number;
  vocalMute: boolean;
  instrumentalMute: boolean;
  harmonyMute: boolean;
  vocalSolo: boolean;
  instrumentalSolo: boolean;
  harmonySolo: boolean;
  masterReverb: number;
  stereoWidth: number;
}

export interface SongPreset {
  id: string;
  title: string;
  genre: 'synthwave' | 'pop' | 'cyberpunk' | 'lofi' | 'rnb' | 'ballad';
  bpm: number;
  key: string;
  lyrics: string;
  noteSequence: { note: string; duration: number; syllable: string }[];
}

export interface AceStepProject {
  format: 'ACE_STEP_STUDIO_V1';
  exportedAt: string;
  model: AceStepModel;
  fusionConfig: FusionConfig;
  musicConfig: MusicArrangement;
  mixerConfig: StemMixerState;
  lyrics: string;
  samplesCount: number;
}
