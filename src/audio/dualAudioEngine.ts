import { Track } from '../types/music';
import { SynthAudioEngine } from './synthEngine';

interface DualEngineCallbacks {
  onTimeUpdate: (seconds: number) => void;
  onDurationChange: (seconds: number) => void;
  onEnded: () => void;
  onError: (message: string) => void;
}

/**
 * Unified playback facade wrapping:
 * 1) SynthAudioEngine (built-in offline tracks)
 * 2) HTMLAudioElement (local uploaded files & custom HTTPS stream URLs)
 */
export class DualAudioEngine {
  private synth: SynthAudioEngine;
  private htmlAudio: HTMLAudioElement;
  private activeMode: 'synth' | 'html' = 'synth';
  private callbacks: DualEngineCallbacks;

  constructor(callbacks: DualEngineCallbacks) {
    this.callbacks = callbacks;

    this.synth = new SynthAudioEngine({
      onTimeUpdate: (t) => {
        if (this.activeMode === 'synth') callbacks.onTimeUpdate(t);
      },
      onEnded: () => {
        if (this.activeMode === 'synth') callbacks.onEnded();
      },
    });

    this.htmlAudio = new Audio();
    this.htmlAudio.preload = 'metadata';

    this.htmlAudio.addEventListener('timeupdate', () => {
      if (this.activeMode === 'html') {
        this.callbacks.onTimeUpdate(this.htmlAudio.currentTime || 0);
      }
    });

    this.htmlAudio.addEventListener('loadedmetadata', () => {
      if (
        this.activeMode === 'html' &&
        Number.isFinite(this.htmlAudio.duration) &&
        this.htmlAudio.duration > 0
      ) {
        this.callbacks.onDurationChange(this.htmlAudio.duration);
      }
    });

    this.htmlAudio.addEventListener('ended', () => {
      if (this.activeMode === 'html') {
        this.callbacks.onEnded();
      }
    });

    this.htmlAudio.addEventListener('error', () => {
      if (this.activeMode === 'html') {
        this.callbacks.onError(
          'Unable to load this audio source. Verify the link is a direct HTTPS audio file or try a local file.',
        );
      }
    });
  }

  loadTrack(track: Track, startAt = 0): void {
    this.synth.stop();
    this.htmlAudio.pause();

    if (track.sourceType === 'synth' && track.synthPreset) {
      this.activeMode = 'synth';
      this.synth.load(track.synthPreset, track.duration, startAt);
      this.callbacks.onDurationChange(track.duration);
      this.callbacks.onTimeUpdate(startAt);
      return;
    }

    this.activeMode = 'html';
    if (!track.streamUrl) {
      this.callbacks.onError('Track is missing a playable audio source.');
      return;
    }

    if (this.htmlAudio.src !== track.streamUrl) {
      this.htmlAudio.src = track.streamUrl;
      this.htmlAudio.load();
    }
    this.htmlAudio.currentTime = startAt;
    this.callbacks.onDurationChange(track.duration);
    this.callbacks.onTimeUpdate(startAt);
  }

  async play(): Promise<void> {
    if (this.activeMode === 'synth') {
      await this.synth.play();
      return;
    }

    try {
      await this.htmlAudio.play();
    } catch {
      this.callbacks.onError(
        'Playback could not start. Click play again or check that the stream URL supports audio playback.',
      );
      throw new Error('HTMLAudio play failed');
    }
  }

  pause(): void {
    if (this.activeMode === 'synth') {
      this.synth.pause();
    } else {
      this.htmlAudio.pause();
    }
  }

  seek(seconds: number): void {
    if (this.activeMode === 'synth') {
      this.synth.seek(seconds);
    } else if (Number.isFinite(seconds)) {
      this.htmlAudio.currentTime = Math.max(0, seconds);
      this.callbacks.onTimeUpdate(this.htmlAudio.currentTime);
    }
  }

  setVolume(volume: number): void {
    const clamped = Math.min(Math.max(0, volume), 1);
    this.synth.setVolume(clamped);
    this.htmlAudio.volume = clamped;
  }

  setMuted(muted: boolean): void {
    this.synth.setMuted(muted);
    this.htmlAudio.muted = muted;
  }

  dispose(): void {
    this.synth.dispose();
    this.htmlAudio.pause();
    this.htmlAudio.removeAttribute('src');
    this.htmlAudio.load();
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
