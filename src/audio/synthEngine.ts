import { SynthPreset } from '../types/music';

/**
 * Real-time Web Audio musical synthesizer engine.
 * Plays warm, calm chords, basslines, melodic motifs, and subtle percussion
 * locally in the browser with accurate play/pause/seek/volume control.
 */
export class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private feedbackGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private preset: SynthPreset | null = null;
  private duration = 0;
  private currentTime = 0;
  private volume = 0.72;
  private isMuted = false;
  private isPlaying = false;

  private lastFrameTimestamp = 0;
  private nextStepTime = 0;
  private currentStep = 0;
  private timerId: number | null = null;
  private activeNodes = new Set<AudioNode>();

  private onTimeUpdate?: (time: number) => void;
  private onEnded?: () => void;

  constructor(callbacks?: {
    onTimeUpdate?: (time: number) => void;
    onEnded?: () => void;
  }) {
    this.onTimeUpdate = callbacks?.onTimeUpdate;
    this.onEnded = callbacks?.onEnded;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume * 0.65;

      // Gentle ambient echo bus for musical warmth
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.feedbackGain = this.ctx.createGain();
      this.feedbackGain.gain.value = 0.28;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1400;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.feedbackGain);
      this.feedbackGain.connect(this.delayNode);
      delayFilter.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);

      // Soft noise buffer for gentle lo-fi brushed hi-hat
      const length = Math.floor(this.ctx.sampleRate * 0.12);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
    }
    return this.ctx;
  }

  load(preset: SynthPreset, duration: number, startAt = 0): void {
    this.stopScheduler();
    this.preset = preset;
    this.duration = Math.max(1, duration);
    this.currentTime = Math.min(Math.max(0, startAt), this.duration);
    this.syncStepFromTime();
  }

  async play(): Promise<void> {
    if (!this.preset) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.isPlaying = true;
    this.lastFrameTimestamp = performance.now();
    this.nextStepTime = ctx.currentTime + 0.04;
    this.syncStepFromTime();

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
    }

    this.timerId = window.setInterval(() => {
      this.tick();
    }, 60);
  }

  pause(): void {
    if (this.isPlaying) {
      const now = performance.now();
      this.currentTime = Math.min(
        this.duration,
        this.currentTime + Math.max(0, (now - this.lastFrameTimestamp) / 1000),
      );
      this.onTimeUpdate?.(this.currentTime);
    }
    this.isPlaying = false;
    this.stopScheduler();
    this.silenceActiveVoices();
  }

  stop(): void {
    this.isPlaying = false;
    this.stopScheduler();
    this.silenceActiveVoices();
    this.currentTime = 0;
  }

  seek(seconds: number): void {
    const clamped = Math.min(Math.max(0, seconds), this.duration);
    this.currentTime = clamped;
    this.lastFrameTimestamp = performance.now();
    this.syncStepFromTime();
    if (this.ctx && this.isPlaying) {
      this.silenceActiveVoices();
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }
    this.onTimeUpdate?.(this.currentTime);
  }

  setVolume(volume: number): void {
    this.volume = Math.min(Math.max(0, volume), 1);
    this.applyGain();
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.applyGain();
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  private applyGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.isMuted ? 0 : this.volume * 0.65;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  private stopScheduler(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private silenceActiveVoices(): void {
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
    });
    this.activeNodes.clear();
  }

  private syncStepFromTime(): void {
    if (!this.preset) return;
    const stepDuration = 60 / this.preset.bpm / 2; // eighth notes
    this.currentStep = Math.floor(this.currentTime / stepDuration);
  }

  private tick(): void {
    if (!this.isPlaying || !this.preset || !this.ctx) return;

    const nowMs = performance.now();
    const elapsedSec = Math.max(0, (nowMs - this.lastFrameTimestamp) / 1000);
    this.lastFrameTimestamp = nowMs;
    this.currentTime += elapsedSec;

    if (this.currentTime >= this.duration) {
      this.currentTime = this.duration;
      this.onTimeUpdate?.(this.currentTime);
      this.isPlaying = false;
      this.stopScheduler();
      this.onEnded?.();
      return;
    }

    this.onTimeUpdate?.(this.currentTime);

    const stepDuration = 60 / this.preset.bpm / 2;
    const scheduleAhead = 0.16;

    while (this.nextStepTime < this.ctx.currentTime + scheduleAhead) {
      this.scheduleStep(this.currentStep, this.nextStepTime, stepDuration, this.preset);
      this.nextStepTime += stepDuration;
      this.currentStep += 1;
    }
  }

  private scheduleStep(
    step: number,
    startTime: number,
    stepDur: number,
    preset: SynthPreset,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.delayNode) return;

    const chordStep = Math.floor(step / 8) % preset.chordProgression.length;
    const localStep = step % 8;

    // Warm chord pad on downbeat of each bar
    if (localStep === 0) {
      const chord = preset.chordProgression[chordStep];
      const barDur = stepDur * 8;
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = preset.padWaveform;
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime((idx - 1.5) * 3.5, startTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(preset.filterCutoff, startTime);

        const peak = 0.065 / chord.length;
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peak, startTime + Math.min(0.45, barDur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + barDur * 0.98);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(startTime);
        osc.stop(startTime + barDur + 0.05);
        this.trackNode(osc);
      });

      // Soft warm bass root
      const bassFreq = preset.bassProgression[chordStep];
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(bassFreq, startTime);
      bassGain.gain.setValueAtTime(0.0001, startTime);
      bassGain.gain.linearRampToValueAtTime(0.11, startTime + 0.08);
      bassGain.gain.exponentialRampToValueAtTime(0.001, startTime + barDur * 0.92);

      bassOsc.connect(bassGain);
      bassGain.connect(this.masterGain);
      bassOsc.start(startTime);
      bassOsc.stop(startTime + barDur + 0.05);
      this.trackNode(bassOsc);
    }

    // Melodic motif note with gentle echo
    const noteFreq = preset.melodyPattern[localStep];
    if (noteFreq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const send = ctx.createGain();

      osc.type = preset.leadWaveform;
      osc.frequency.setValueAtTime(noteFreq, startTime);

      const noteDur = stepDur * 1.9;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.075, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + noteDur);

      send.gain.value = preset.reverbMix;

      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(send);
      send.connect(this.delayNode);

      osc.start(startTime);
      osc.stop(startTime + noteDur + 0.04);
      this.trackNode(osc);
    }

    // Subtle percussion pulse for Lo-Fi / Electronic / Chillhop
    if (preset.hasPulse) {
      if (preset.pulseStyle === 'warm-kick' && (localStep === 0 || localStep === 4)) {
        this.scheduleKick(startTime);
      } else if (preset.pulseStyle === 'soft-brush' && (localStep === 0 || localStep === 5)) {
        this.scheduleKick(startTime, 0.09);
      }

      if (localStep % 2 === 1 && this.noiseBuffer) {
        this.scheduleBrush(startTime);
      }
    }
  }

  private scheduleKick(startTime: number, level = 0.14): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.14);

    gain.gain.setValueAtTime(level, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.24);
    this.trackNode(osc);
  }

  private scheduleBrush(startTime: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.018, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.07);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(startTime);
    source.stop(startTime + 0.08);
    this.trackNode(source);
  }

  private trackNode(node: AudioNode): void {
    this.activeNodes.add(node);
    if ('onended' in node) {
      (node as OscillatorNode).onended = () => {
        this.activeNodes.delete(node);
      };
    }
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
