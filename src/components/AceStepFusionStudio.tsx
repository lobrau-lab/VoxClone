/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Music,
  Sliders,
  Layers,
  Play,
  Pause,
  RotateCcw,
  Download,
  Upload,
  Cpu,
  Activity,
  Volume2,
  VolumeX,
  Radio,
  FileCode,
  CheckCircle,
  Wand2,
  Disc3,
  SlidersHorizontal,
  RefreshCw,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AceStepModel,
  FusionConfig,
  MusicArrangement,
  StemMixerState,
  SongPreset,
  AceStepProject,
} from '../types/acestep';
import { renderAceStepFusion, SynthesisResult } from '../utils/audioSynthesis';

interface VoiceSample {
  id: string;
  name: string;
  data: string;
  duration: number;
}

interface AceStepFusionStudioProps {
  samples: VoiceSample[];
  isModelTrained: boolean;
  onNavigateToTrain: () => void;
}

// Built-in Ace-Step Studio Neural Models
const ACE_STEP_MODELS: AceStepModel[] = [
  {
    id: 'ace-step-v28-ultra',
    name: 'Ace-Step v2.8 Ultra Resonance',
    version: '2.8.4',
    category: 'ultra',
    description: 'Flagship multi-step acoustic diffusion model with harmonic overtones and high dynamic range.',
    defaultSteps: 65,
    timbreVibrancy: 95,
    formantColor: '#10b981',
    recommendedGenres: ['synthwave', 'pop', 'ballad'],
    badge: 'Flagship V2.8',
    acousticMatrix: { resonance: 0.92, airiness: 0.25, compression: 0.78, glideRate: 0.05 },
  },
  {
    id: 'ace-step-neo-pop',
    name: 'Ace-Step Neo-Pop Idol',
    version: '2.4.1',
    category: 'pop',
    description: 'Crystalline high-end brightness and rapid phonetic articulation optimized for contemporary Pop & EDM.',
    defaultSteps: 40,
    timbreVibrancy: 88,
    formantColor: '#06b6d4',
    recommendedGenres: ['pop', 'synthwave'],
    badge: 'Pop Crisp',
    acousticMatrix: { resonance: 0.85, airiness: 0.45, compression: 0.85, glideRate: 0.08 },
  },
  {
    id: 'ace-step-cyber-trance',
    name: 'Ace-Step Cyber-Trance Core',
    version: '3.1.0-beta',
    category: 'cyberpunk',
    description: 'Hard-tuned vocal formant tracking with synthetic edge, stereo phase chorus, and punchy transients.',
    defaultSteps: 50,
    timbreVibrancy: 92,
    formantColor: '#a855f7',
    recommendedGenres: ['cyberpunk', 'synthwave'],
    badge: 'Cyberpunk Lead',
    acousticMatrix: { resonance: 0.98, airiness: 0.15, compression: 0.95, glideRate: 0.03 },
  },
  {
    id: 'ace-step-rnb-soul',
    name: 'Ace-Step R&B Velvet Belter',
    version: '2.6.2',
    category: 'rnb',
    description: 'Deep chest resonance, warm mid-range, expressive melismatic vibrato, and intimate dynamics.',
    defaultSteps: 65,
    timbreVibrancy: 90,
    formantColor: '#f59e0b',
    recommendedGenres: ['rnb', 'ballad', 'lofi'],
    badge: 'Warm Soul',
    acousticMatrix: { resonance: 0.88, airiness: 0.35, compression: 0.72, glideRate: 0.07 },
  },
  {
    id: 'ace-step-lofi-tape',
    name: 'Ace-Step Lo-Fi Vintage Tape',
    version: '1.9.0',
    category: 'lofi',
    description: 'Soft harmonic tape saturation, airy breathiness, and relaxed micro-pitch fluctuations.',
    defaultSteps: 40,
    timbreVibrancy: 78,
    formantColor: '#ec4899',
    recommendedGenres: ['lofi', 'ballad'],
    badge: 'Vintage Lo-Fi',
    acousticMatrix: { resonance: 0.70, airiness: 0.65, compression: 0.60, glideRate: 0.09 },
  },
];

const SONG_PRESETS: SongPreset[] = [
  {
    id: 'neon-horizon',
    title: 'Neon Horizon',
    genre: 'synthwave',
    bpm: 118,
    key: 'A Minor',
    lyrics: `[Verse 1]\nNeon lights in the pouring rain\nElectric pulses through every vein\n\n[Chorus]\nFly with me past the neon glow\nWhere only electric dreams can go\nWe ride the sonic wave tonight`,
    noteSequence: [
      { note: 'A4', duration: 0.5, syllable: 'Ne' },
      { note: 'C5', duration: 0.5, syllable: 'on' },
      { note: 'B4', duration: 0.5, syllable: 'lights' },
      { note: 'G4', duration: 1.0, syllable: 'glow' },
    ],
  },
  {
    id: 'future-starlight',
    title: 'Future Starlight',
    genre: 'pop',
    bpm: 124,
    key: 'C Major',
    lyrics: `[Verse 1]\nSignals beaming into the blue\nEvery frequency leads to you\n\n[Chorus]\nShining bright like a star tonight\nFeel the rhythm taking flight\nNothing can stop this melody`,
    noteSequence: [
      { note: 'C4', duration: 0.5, syllable: 'Sig' },
      { note: 'E4', duration: 0.5, syllable: 'nals' },
      { note: 'G4', duration: 0.75, syllable: 'beam' },
      { note: 'C5', duration: 1.0, syllable: 'ing' },
    ],
  },
  {
    id: 'happy-birthday-remix',
    title: 'Happy Birthday (Ace-Step Dance Remix)',
    genre: 'pop',
    bpm: 128,
    key: 'G Major',
    lyrics: `Happy birthday to you\nHappy birthday to you\nHappy birthday dear creator\nHappy birthday to you!`,
    noteSequence: [
      { note: 'D4', duration: 0.75, syllable: 'Hap' },
      { note: 'D4', duration: 0.25, syllable: 'py' },
      { note: 'E4', duration: 1.0, syllable: 'birth' },
      { note: 'D4', duration: 1.0, syllable: 'day' },
      { note: 'G4', duration: 1.0, syllable: 'to' },
      { note: 'F#4', duration: 2.0, syllable: 'you' },
    ],
  },
  {
    id: 'midnight-drive',
    title: 'Midnight Drive',
    genre: 'cyberpunk',
    bpm: 130,
    key: 'D Minor',
    lyrics: `[Verse]\nGrid lines blurring under dark skies\nReflections shining in digital eyes\n\n[Chorus]\nAccelerate into overdrive\nThis is where the phantom sounds survive`,
    noteSequence: [
      { note: 'D4', duration: 0.5, syllable: 'Grid' },
      { note: 'F4', duration: 0.5, syllable: 'lines' },
      { note: 'A4', duration: 0.5, syllable: 'blur' },
      { note: 'D5', duration: 1.0, syllable: 'ring' },
    ],
  },
];

export const AceStepFusionStudio: React.FC<AceStepFusionStudioProps> = ({
  samples,
  isModelTrained,
  onNavigateToTrain,
}) => {
  // Selected Ace-Step Model
  const [selectedModel, setSelectedModel] = useState<AceStepModel>(ACE_STEP_MODELS[0]);
  const [modelsList, setModelsList] = useState<AceStepModel[]>(ACE_STEP_MODELS);

  // Fusion Matrix Configuration
  const [fusion, setFusion] = useState<FusionConfig>({
    cloneWeight: 75,
    modelWeight: 25,
    diffusionSteps: 65,
    vocalPitch: 0,
    vibratoDepth: 55,
    vibratoSpeed: 5.6,
    breathiness: 25,
    vocalTension: 60,
    formantShift: 0,
    octaveOffset: 0,
  });

  // Music Arrangement Configuration
  const [music, setMusic] = useState<MusicArrangement>({
    genre: 'synthwave',
    bpm: 118,
    key: 'A Minor',
    useCustomStem: false,
    customStemData: null,
    customStemName: null,
    drumPattern: 'four_on_floor',
    bassTone: 'analog_saw',
    leadSynth: 'poly_brass',
  });

  // Lyrics & Presets
  const [lyrics, setLyrics] = useState(SONG_PRESETS[0].lyrics);
  const [selectedPreset, setSelectedPreset] = useState<string>(SONG_PRESETS[0].id);

  // Mixer State
  const [mixer, setMixer] = useState<StemMixerState>({
    vocalVolume: 1.0,
    instrumentalVolume: 0.9,
    harmonyVolume: 0.65,
    vocalPan: 0,
    instrumentalPan: 0,
    vocalMute: false,
    instrumentalMute: false,
    harmonyMute: false,
    vocalSolo: false,
    instrumentalSolo: false,
    harmonySolo: false,
    masterReverb: 0.35,
    stereoWidth: 0.8,
  });

  // Synthesis & Playback State
  const [isFusing, setIsFusing] = useState(false);
  const [fusionStep, setFusionStep] = useState(0);
  const [fusionStatusText, setFusionStatusText] = useState('');
  const [synthesisResult, setSynthesisResult] = useState<SynthesisResult | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // AI Assistant State
  const [isAiArranging, setIsAiArranging] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);

  // Audio References
  const masterAudioRef = useRef<HTMLAudioElement | null>(null);
  const modelFileInputRef = useRef<HTMLInputElement>(null);
  const stemFileInputRef = useRef<HTMLInputElement>(null);

  // Sync Master Audio Playback position
  useEffect(() => {
    const audio = masterAudioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [synthesisResult]);

  // Load Preset
  const handleSelectPreset = (presetId: string) => {
    const preset = SONG_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPreset(preset.id);
    setLyrics(preset.lyrics);
    setMusic((prev) => ({
      ...prev,
      genre: preset.genre,
      bpm: preset.bpm,
      key: preset.key,
    }));
  };

  // Custom Ace-Step Model Import (.acestep / .ace / JSON)
  const handleImportAceStepModel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const importedModel: AceStepModel = {
          id: `custom-ace-${Date.now()}`,
          name: json.name || file.name.replace(/\.[^/.]+$/, ''),
          version: json.version || '1.0-custom',
          category: 'custom',
          description: json.description || 'User imported Ace-Step Studio neural profile.',
          defaultSteps: json.defaultSteps || 50,
          timbreVibrancy: json.timbreVibrancy || 85,
          formantColor: '#ec4899',
          recommendedGenres: json.recommendedGenres || ['synthwave', 'pop'],
          badge: 'Custom Ace-Step',
          acousticMatrix: json.acousticMatrix || {
            resonance: 0.85,
            airiness: 0.35,
            compression: 0.75,
            glideRate: 0.06,
          },
        };

        setModelsList((prev) => [importedModel, ...prev]);
        setSelectedModel(importedModel);
      } catch (err) {
        console.error('Failed to parse Ace-Step model JSON:', err);
      }
    };
    reader.readAsText(file);
  };

  // Custom Instrumental Stem Upload
  const handleUploadInstrumentalStem = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setMusic((prev) => ({
        ...prev,
        useCustomStem: true,
        customStemData: base64,
        customStemName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  // Call Gemini AI Arranger to optimize lyrics and melody
  const handleAiArrange = async () => {
    setIsAiArranging(true);
    setAiAdvice(null);

    try {
      const response = await fetch('/api/acestep/arrange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genre: music.genre,
          lyrics,
          bpm: music.bpm,
          key: music.key,
          modelName: selectedModel.name,
          voiceTimbre: `${samples.length} trained voice sample profile`,
        }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        if (resData.data.optimizedLyrics) {
          setLyrics(resData.data.optimizedLyrics);
        }
        if (resData.data.suggestedBpm) {
          setMusic((prev) => ({ ...prev, bpm: resData.data.suggestedBpm }));
        }
        setAiAdvice(
          `${resData.data.melodicGuidance || ''} — ${resData.data.arrangementNotes || ''}`
        );
      }
    } catch (err) {
      console.error('AI arrange failed:', err);
    } finally {
      setIsAiArranging(false);
    }
  };

  // Perform Audio Fusion & Synthesis
  const handleSynthesizeFusion = async () => {
    if (!isModelTrained && samples.length === 0) {
      onNavigateToTrain();
      return;
    }

    setIsFusing(true);
    setFusionStep(0);
    setFusionStatusText('Initializing Ace-Step Diffusion Engine...');

    const totalSteps = fusion.diffusionSteps;
    const interval = setInterval(() => {
      setFusionStep((prev) => {
        const next = Math.min(totalSteps, prev + Math.floor(Math.random() * 8) + 4);
        if (next < totalSteps * 0.3) {
          setFusionStatusText(`Step ${next}/${totalSteps}: Extracting Clone Timbre & Formants...`);
        } else if (next < totalSteps * 0.7) {
          setFusionStatusText(`Step ${next}/${totalSteps}: Fusing with ${selectedModel.name}...`);
        } else if (next < totalSteps) {
          setFusionStatusText(`Step ${next}/${totalSteps}: Synthesizing Multitrack ${music.genre.toUpperCase()} Stems...`);
        } else {
          setFusionStatusText('Finalizing Stereo Master Mix...');
        }
        return next;
      });
    }, 120);

    try {
      const result = await renderAceStepFusion({
        model: selectedModel,
        fusion,
        music,
        mixer,
        lyrics,
        voiceSampleCount: samples.length,
      });

      clearInterval(interval);
      setFusionStep(totalSteps);
      setSynthesisResult(result);
      setIsPlaying(false);
    } catch (err) {
      console.error('Audio fusion synthesis error:', err);
      clearInterval(interval);
    } finally {
      setIsFusing(false);
    }
  };

  // Toggle Master Playback
  const togglePlayMaster = () => {
    if (!masterAudioRef.current) return;
    if (isPlaying) {
      masterAudioRef.current.pause();
      setIsPlaying(false);
    } else {
      masterAudioRef.current.play();
      setIsPlaying(true);
    }
  };

  // Export Ace-Step Project JSON
  const handleExportProject = () => {
    const project: AceStepProject = {
      format: 'ACE_STEP_STUDIO_V1',
      exportedAt: new Date().toISOString(),
      model: selectedModel,
      fusionConfig: fusion,
      musicConfig: music,
      mixerConfig: mixer,
      lyrics,
      samplesCount: samples.length,
    };

    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `acestep_fusion_${selectedModel.id}_${Date.now()}.acestep`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Download Audio Blob Helper
  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Top Banner: Ace-Step Fusion Architecture Overview */}
      <div className="glass-panel p-6 border-emerald-500/20 bg-gradient-to-r from-emerald-950/30 via-zinc-950 to-purple-950/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <Disc3 className="w-3 h-3 animate-spin text-emerald-400" /> Ace-Step Studio Fusion Matrix
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">v2.8 Acoustic Diffusion</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              Voice Clone × Ace-Step Neural Music Studio
            </h2>
            <p className="text-zinc-400 text-xs md:text-sm max-w-2xl leading-relaxed">
              Fuse the unique vocal timbre of your trained voice clone with Ace-Step Studio's professional singing diffusion backbone.
              Create full-length musical arrangements with dynamic lead singing, backing harmonies, and synchronized multi-stem export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => modelFileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-medium flex items-center gap-2 transition-all"
              title="Import .acestep or .ace model weights profile"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              Import Ace Model
            </button>
            <input
              type="file"
              ref={modelFileInputRef}
              className="hidden"
              accept=".json,.acestep,.ace"
              onChange={handleImportAceStepModel}
            />

            <button
              onClick={handleExportProject}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-medium flex items-center gap-2 transition-all"
            >
              <FileCode className="w-3.5 h-3.5 text-purple-400" />
              Export .acestep
            </button>
          </div>
        </div>

        {/* Warning if no voice samples trained */}
        {!isModelTrained && (
          <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <Info className="w-4 h-4 shrink-0" />
              <span>
                Your voice model is not trained yet. Fusing will use a baseline neural profile. Train your voice in the <strong>TRAIN</strong> tab for authentic cloned vocals!
              </span>
            </div>
            <button
              onClick={onNavigateToTrain}
              className="text-xs px-3 py-1 bg-amber-500 text-black font-semibold rounded-lg hover:bg-amber-400 shrink-0"
            >
              Train Voice First
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Ace-Step Model Picker & Fusion Matrix Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Section 1: Ace-Step Model Selector */}
          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" /> 1. Select Ace-Step Model
              </h3>
              <span className="text-[10px] text-zinc-500 font-mono">
                {modelsList.length} Models Loaded
              </span>
            </div>

            <div className="space-y-2.5 max-h-[310px] overflow-y-auto pr-1">
              {modelsList.map((m) => {
                const isSelected = selectedModel.id === m.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => {
                      setSelectedModel(m);
                      setFusion((f) => ({ ...f, diffusionSteps: m.defaultSteps }));
                    }}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-zinc-800/80 border-emerald-500/60 shadow-lg shadow-emerald-950/20'
                        : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-white">{m.name}</p>
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider"
                            style={{
                              backgroundColor: `${m.formantColor}20`,
                              color: m.formantColor,
                              border: `1px solid ${m.formantColor}40`,
                            }}
                          >
                            {m.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                          {m.description}
                        </p>
                      </div>
                      {isSelected && (
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-zinc-800/60 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                      <span>Diffusion Steps: {m.defaultSteps}</span>
                      <span>Resonance: {(m.acousticMatrix.resonance * 100).toFixed(0)}%</span>
                      <span>Airiness: {(m.acousticMatrix.airiness * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Fusion Weight & Acoustic Matrix */}
          <div className="glass-panel p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" /> 2. Fusion & Timbre Balance
              </h3>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                {fusion.cloneWeight}% Clone / {100 - fusion.cloneWeight}% Ace
              </span>
            </div>

            {/* Timbre vs Ace Model Weight Slider */}
            <div>
              <div className="flex justify-between text-[11px] mb-1.5 text-zinc-400">
                <span className="font-semibold text-emerald-400">Voice Clone Timbre</span>
                <span className="font-semibold text-purple-400">Ace-Step Dynamics</span>
              </div>
              <input
                type="range"
                min="10"
                max="95"
                step="1"
                value={fusion.cloneWeight}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setFusion((prev) => ({
                    ...prev,
                    cloneWeight: val,
                    modelWeight: 100 - val,
                  }));
                }}
                className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 font-mono mt-1">
                <span>Natural Timbre Focus</span>
                <span>Hyper-Melodic Expression</span>
              </div>
            </div>

            {/* Diffusion Steps Selection */}
            <div>
              <label className="text-[10px] uppercase tracking-wider text-zinc-400 mb-2 block font-semibold">
                Diffusion Inference Steps
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[20, 40, 65, 100].map((steps) => (
                  <button
                    key={steps}
                    onClick={() => setFusion((f) => ({ ...f, diffusionSteps: steps }))}
                    className={`py-1.5 px-2 rounded-lg text-xs font-mono transition-all border ${
                      fusion.diffusionSteps === steps
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {steps} {steps === 20 ? '(Draft)' : steps === 65 ? '(Studio)' : steps === 100 ? '(Hi-Fi)' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Vocal Fine Tuning Sliders */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
                  <span>Pitch Shift</span>
                  <span className="font-mono text-emerald-400">
                    {fusion.vocalPitch > 0 ? `+${fusion.vocalPitch}` : fusion.vocalPitch} st
                  </span>
                </div>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step="1"
                  value={fusion.vocalPitch}
                  onChange={(e) => setFusion((f) => ({ ...f, vocalPitch: parseInt(e.target.value) }))}
                  className="w-full accent-emerald-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
                  <span>Formant Shift</span>
                  <span className="font-mono text-emerald-400">
                    {fusion.formantShift > 0 ? `+${fusion.formantShift}` : fusion.formantShift}
                  </span>
                </div>
                <input
                  type="range"
                  min="-5"
                  max="5"
                  step="1"
                  value={fusion.formantShift}
                  onChange={(e) => setFusion((f) => ({ ...f, formantShift: parseInt(e.target.value) }))}
                  className="w-full accent-emerald-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
                  <span>Vibrato Depth</span>
                  <span className="font-mono text-emerald-400">{fusion.vibratoDepth}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={fusion.vibratoDepth}
                  onChange={(e) => setFusion((f) => ({ ...f, vibratoDepth: parseInt(e.target.value) }))}
                  className="w-full accent-emerald-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
                  <span>Breathiness</span>
                  <span className="font-mono text-emerald-400">{fusion.breathiness}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={fusion.breathiness}
                  onChange={(e) => setFusion((f) => ({ ...f, breathiness: parseInt(e.target.value) }))}
                  className="w-full accent-emerald-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Music Arranger, Song Lyrics, Synthesize Button, Multitrack Console */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 3: Music Arrangement & Song Presets */}
          <div className="glass-panel p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Music className="w-4 h-4 text-emerald-400" /> 3. Song Production & Backing Track
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500">Presets:</span>
                <select
                  value={selectedPreset}
                  onChange={(e) => handleSelectPreset(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 rounded-lg px-2.5 py-1 focus:outline-none focus:border-emerald-500"
                >
                  {SONG_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.genre})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Musical Genre, BPM, Key Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1 block">
                  Genre Style
                </label>
                <select
                  value={music.genre}
                  onChange={(e) => setMusic((m) => ({ ...m, genre: e.target.value as any }))}
                  className="w-full bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500 font-medium"
                >
                  <option value="synthwave">Synthwave Neon</option>
                  <option value="pop">Future Pop</option>
                  <option value="cyberpunk">Cyberpunk Electro</option>
                  <option value="lofi">Lo-Fi Chill</option>
                  <option value="rnb">R&B Midnight</option>
                  <option value="ballad">Acoustic Ballad</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                  <span>Tempo</span>
                  <span className="font-mono text-emerald-400">{music.bpm} BPM</span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="160"
                  step="1"
                  value={music.bpm}
                  onChange={(e) => setMusic((m) => ({ ...m, bpm: parseInt(e.target.value) }))}
                  className="w-full accent-emerald-500 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer mt-2"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1 block">
                  Musical Key
                </label>
                <select
                  value={music.key}
                  onChange={(e) => setMusic((m) => ({ ...m, key: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500 font-medium"
                >
                  <option value="A Minor">A Minor (Am)</option>
                  <option value="C Major">C Major (C)</option>
                  <option value="D Minor">D Minor (Dm)</option>
                  <option value="G Major">G Major (G)</option>
                  <option value="F Major">F Major (F)</option>
                  <option value="E Minor">E Minor (Em)</option>
                </select>
              </div>
            </div>

            {/* Custom Instrumental Stem Upload toggle */}
            <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Disc3 className="w-4 h-4 text-purple-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-300">
                    {music.customStemName ? `Custom Stem: ${music.customStemName}` : 'Use Built-in Multi-Stem Synth'}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {music.customStemName ? 'Custom backing track active' : 'Or load your own instrumental WAV stem'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => stemFileInputRef.current?.click()}
                className="text-[11px] px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium rounded-lg border border-zinc-700 transition-all shrink-0"
              >
                {music.customStemName ? 'Replace Stem' : 'Upload Backing Stem'}
              </button>
              <input
                type="file"
                ref={stemFileInputRef}
                className="hidden"
                accept="audio/*"
                onChange={handleUploadInstrumentalStem}
              />
            </div>

            {/* Lyrics Editor with AI Assistant */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
                  Vocal Lyrics & Phrasing
                </label>
                <button
                  disabled={isAiArranging}
                  onClick={handleAiArrange}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Wand2 className={`w-3.5 h-3.5 ${isAiArranging ? 'animate-spin' : ''}`} />
                  {isAiArranging ? 'Arranging with Gemini AI...' : 'AI Lyric & Melody Enhancer'}
                </button>
              </div>
              <textarea
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Enter song lyrics to be sung by the fused voice clone..."
                rows={5}
                className="w-full input-field font-sans text-sm resize-none text-zinc-200 leading-relaxed"
              />
              {aiAdvice && (
                <div className="mt-2 p-2.5 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-[11px] text-emerald-300 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{aiAdvice}</span>
                </div>
              )}
            </div>

            {/* Main Action: Fuse Voice Clone & Synthesize Track */}
            <div className="pt-2">
              <button
                disabled={isFusing}
                onClick={handleSynthesizeFusion}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-emerald-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                {isFusing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-950" />
                    Synthesizing Multi-Stem Music...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-emerald-950" />
                    Fuse Voice Clone with {selectedModel.name} & Generate Song
                  </>
                )}
              </button>

              {/* Progress Bar when fusing */}
              {isFusing && (
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-400 font-mono">
                    <span>{fusionStatusText}</span>
                    <span className="text-emerald-400 font-bold">
                      {Math.round((fusionStep / fusion.diffusionSteps) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden border border-zinc-800">
                    <motion.div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400"
                      initial={{ width: 0 }}
                      animate={{ width: `${(fusionStep / fusion.diffusionSteps) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Interactive Multitrack Studio Console & Stem Visualizer */}
          <AnimatePresence>
            {synthesisResult && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel p-6 space-y-6 border-emerald-500/40 bg-zinc-950/80 shadow-2xl"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={togglePlayMaster}
                      className="w-12 h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 flex items-center justify-center shadow-lg shadow-emerald-500/25 transition-all transform active:scale-95"
                    >
                      {isPlaying ? (
                        <Pause className="w-6 h-6 fill-current" />
                      ) : (
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      )}
                    </button>
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        {selectedPreset ? SONG_PRESETS.find((p) => p.id === selectedPreset)?.title : 'Fused Ace-Step Song'}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono">
                          {music.genre.toUpperCase()} • {music.bpm} BPM
                        </span>
                      </h4>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Voice Clone Lead Vocals + {selectedModel.name} Backing Arrangement
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-sm text-emerald-400 font-bold">
                      {currentTime.toFixed(1)}s / {synthesisResult.duration.toFixed(1)}s
                    </div>
                    <span className="text-[10px] text-zinc-500 uppercase tracking-widest">
                      Studio Stems Synchronized
                    </span>
                  </div>
                </div>

                {/* Animated Waveform & Spectrum Visualizer */}
                <div className="bg-zinc-900/90 rounded-2xl p-4 border border-zinc-800">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono mb-2">
                    <span className="flex items-center gap-1.5">
                      <Radio className={`w-3.5 h-3.5 ${isPlaying ? 'text-emerald-400 animate-pulse' : 'text-zinc-600'}`} />
                      Master Output Spectrum & Phase Waveform
                    </span>
                    <span>44.1kHz • 16-bit Stereo PCM</span>
                  </div>

                  <div className="h-20 flex items-end justify-between gap-1 pt-2">
                    {synthesisResult.waveformData.map((peak, idx) => {
                      const active = (currentTime / synthesisResult.duration) * synthesisResult.waveformData.length >= idx;
                      return (
                        <div
                          key={idx}
                          className={`w-full rounded-full transition-all duration-75 ${
                            active
                              ? 'bg-gradient-to-t from-emerald-500 to-teal-300 shadow-sm shadow-emerald-400/30'
                              : 'bg-zinc-800'
                          }`}
                          style={{
                            height: `${Math.max(12, peak * (isPlaying ? (idx % 2 === 0 ? 95 : 80) : 60))}%`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Hidden Audio Element for Master Stream */}
                <audio
                  ref={masterAudioRef}
                  src={URL.createObjectURL(synthesisResult.masterBlob)}
                  className="hidden"
                />

                {/* Multitrack Mixer Stems (Lead Vocal, Instrumental, Harmony) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <span className="flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                      Multitrack Stem Mixer
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">Live Stem Control</span>
                  </div>

                  {/* Stem 1: Lead Vocal Stem */}
                  <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs font-mono">
                        V1
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-200">Lead Vocal Stem</p>
                        <p className="text-[10px] text-zinc-500 font-mono">
                          Fused Voice Clone ({fusion.cloneWeight}%) + Formants
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 flex-1 max-w-xs">
                      <Volume2 className="w-4 h-4 text-zinc-400 shrink-0" />
                      <input
                        type="range"
                        min="0"
                        max="1.5"
                        step="0.05"
                        value={mixer.vocalVolume}
                        onChange={(e) => setMixer((m) => ({ ...m, vocalVolume: parseFloat(e.target.value) }))}
                        className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-zinc-400 w-10 text-right">
                        {(mixer.vocalVolume * 100).toFixed(0)}%
                      </span>
                    </div>

                    <button
                      onClick={() => downloadBlob(synthesisResult.vocalBlob, 'voxclone_lead_vocal_stem.wav')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      Export Stem
                    </button>
                  </div>

                  {/* Stem 2: Instrumental Music Stem */}
                  <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs font-mono">
                        M2
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-200">Instrumental Backing Stem</p>
                        <p className="text-[10px] text-zinc-500 font-mono">
                          Drums, Bass Synth, Poly Pad, Lead Arp ({music.genre})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 flex-1 max-w-xs">
                      <Volume2 className="w-4 h-4 text-zinc-400 shrink-0" />
                      <input
                        type="range"
                        min="0"
                        max="1.5"
                        step="0.05"
                        value={mixer.instrumentalVolume}
                        onChange={(e) => setMixer((m) => ({ ...m, instrumentalVolume: parseFloat(e.target.value) }))}
                        className="w-full accent-purple-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-zinc-400 w-10 text-right">
                        {(mixer.instrumentalVolume * 100).toFixed(0)}%
                      </span>
                    </div>

                    <button
                      onClick={() => downloadBlob(synthesisResult.instrumentalBlob, 'acestep_instrumental_stem.wav')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <Download className="w-3.5 h-3.5 text-purple-400" />
                      Export Stem
                    </button>
                  </div>

                  {/* Stem 3: Harmony / Chorus Vocal Stem */}
                  <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs font-mono">
                        H3
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-200">Harmony Vocal Stem</p>
                        <p className="text-[10px] text-zinc-500 font-mono">
                          Ace-Step Polyphonic Chorus & Reverb Spread
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 flex-1 max-w-xs">
                      <Volume2 className="w-4 h-4 text-zinc-400 shrink-0" />
                      <input
                        type="range"
                        min="0"
                        max="1.5"
                        step="0.05"
                        value={mixer.harmonyVolume}
                        onChange={(e) => setMixer((m) => ({ ...m, harmonyVolume: parseFloat(e.target.value) }))}
                        className="w-full accent-cyan-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-zinc-400 w-10 text-right">
                        {(mixer.harmonyVolume * 100).toFixed(0)}%
                      </span>
                    </div>

                    <button
                      onClick={() => downloadBlob(synthesisResult.harmonyBlob, 'acestep_harmony_stem.wav')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <Download className="w-3.5 h-3.5 text-cyan-400" />
                      Export Stem
                    </button>
                  </div>
                </div>

                {/* Master Export Suite */}
                <div className="pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>All stems rendered in lossless 44.1kHz studio WAV format.</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => downloadBlob(synthesisResult.masterBlob, 'voxclone_acestep_master_song.wav')}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
                    >
                      <Download className="w-4 h-4" />
                      Download Master Song (.wav)
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
