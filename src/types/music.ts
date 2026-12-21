export type RepeatMode = 'off' | 'all' | 'one';

export type FilterDimension = 'all' | 'artist' | 'album' | 'genre';

export type AudioSourceType = 'synth' | 'local-file' | 'stream-url';

export type ActiveView = 'library' | 'now-playing' | 'guide';

export interface SynthPreset {
  bpm: number;
  keyLabel: string;
  chordProgression: number[][];
  bassProgression: number[];
  melodyPattern: number[];
  leadWaveform: OscillatorType;
  padWaveform: OscillatorType;
  filterCutoff: number;
  reverbMix: number;
  hasPulse: boolean;
  pulseStyle: 'none' | 'soft-brush' | 'warm-kick' | 'ambient-shimmer';
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number;
  duration: number;
  coverUrl: string;
  coverFallbackGradient: string;
  sourceType: AudioSourceType;
  streamUrl?: string;
  synthPreset?: SynthPreset;
  isFavorite: boolean;
  isCustom?: boolean;
}

export interface NewTrackInput {
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  sourceType: 'local-file' | 'stream-url';
  streamUrl: string;
}

export interface PlayerPreferences {
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
}

export interface CodeBlock {
  label: string;
  language: string;
  code: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  summary: string;
  detail?: string;
  command?: string;
  codeBlock?: CodeBlock;
}

export interface ChecklistSection {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  items: ChecklistItem[];
}

export interface TroubleshootingItem {
  id: string;
  symptom: string;
  cause: string;
  fix: string;
  command?: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'neutral' | 'error' | 'success';
}
