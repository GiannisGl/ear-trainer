import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Audio {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private ensureContext(): AudioContext {
    if (!this.audioContext) {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const gain = context.createGain();
      gain.gain.value = 0.2;
      
      // Create analyser for waveform visualization
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      
      gain.connect(analyser);
      analyser.connect(context.destination);
      
      this.audioContext = context;
      this.masterGain = gain;
      this.analyser = analyser;
    }
    return this.audioContext!;
  }

  getAnalyser(): AnalyserNode | null {
    this.ensureContext();
    return this.analyser;
  }

  getSampleRate(): number {
    const ctx = this.ensureContext();
    return ctx.sampleRate;
  }

  async resume(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state !== 'running') {
      await ctx.resume();
    }
  }

  playTone(frequencyHz: number, durationMs: number): number {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const durationSec = durationMs / 1000;

    const oscillator = ctx.createOscillator();
    const amp = ctx.createGain();
    
    // Use sine wave for pure fundamental tone
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequencyHz, now);

    // Add low-pass filter to remove any high-frequency artifacts
    // Set cutoff to just above the fundamental to preserve the tone but filter harmonics
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(frequencyHz * 1.1, now); // Just above fundamental, filters out 2nd harmonic (2x) and above
    filter.Q.setValueAtTime(0.707, now); // Butterworth response for smooth rolloff

    // Simple envelope to reduce clicks
    const attack = 0.01;
    const release = 0.05;
    const maxGain = 0.8; // Slightly lower to avoid any clipping
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(maxGain, now + attack);
    amp.gain.setValueAtTime(maxGain, now + durationSec - release);
    amp.gain.linearRampToValueAtTime(0, now + durationSec);

    // Connect: oscillator -> filter -> amp -> masterGain
    oscillator.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain!);
    oscillator.start(now);
    oscillator.stop(now + durationSec);

    return durationMs;
  }

  playInterval(baseFrequencyHz: number, semitoneSteps: number, noteDurationMs = 800, gapMs = 200): number {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const secondFreq = baseFrequencyHz * Math.pow(2, semitoneSteps / 12);

    // First note
    this.scheduleToneAt(baseFrequencyHz, now, noteDurationMs);

    // Second note after gap
    const startSecondAt = now + (noteDurationMs + gapMs) / 1000;
    this.scheduleToneAt(secondFreq, startSecondAt, noteDurationMs);

    return noteDurationMs * 2 + gapMs;
  }

  playIntervalTogether(baseFrequencyHz: number, semitoneSteps: number, durationMs = 800): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const secondFreq = baseFrequencyHz * Math.pow(2, semitoneSteps / 12);

    // Play both notes simultaneously
    this.scheduleToneAt(baseFrequencyHz, now, durationMs);
    this.scheduleToneAt(secondFreq, now, durationMs);
  }

  /**
   * Play an interval sequentially (two notes separately)
   * @param baseFrequencyHz Base frequency in Hz
   * @param semitoneSteps Semitone steps (can be negative for descending)
   * @param callbacks Callbacks for state updates during playback
   * @param noteDurationMs Duration of each note in milliseconds (default: 800)
   * @param gapMs Gap between sequential notes in milliseconds (default: 200)
   * @returns Promise that resolves when playback completes
   */
  async playIntervalSequential(
    baseFrequencyHz: number,
    semitoneSteps: number,
    callbacks: {
      onFirstNote?: () => void;
      onSecondNote?: () => void;
      onComplete?: () => void;
      onClear?: () => void;
    } = {},
    noteDurationMs = 800,
    gapMs = 200
  ): Promise<void> {
    await this.resume();

    const { onFirstNote, onSecondNote, onComplete, onClear } = callbacks;

    if (onFirstNote) onFirstNote();
    this.playInterval(baseFrequencyHz, semitoneSteps, noteDurationMs, gapMs);

    setTimeout(() => {
      if (onClear) onClear();
      setTimeout(() => {
        if (onSecondNote) onSecondNote();
        setTimeout(() => {
          if (onClear) onClear();
          if (onComplete) onComplete();
        }, noteDurationMs);
      }, gapMs);
    }, noteDurationMs);
  }

  /**
   * Play an interval as harmony (both notes simultaneously)
   * @param baseFrequencyHz Base frequency in Hz
   * @param semitoneSteps Semitone steps (can be negative for descending)
   * @param callbacks Callbacks for state updates during playback
   * @param noteDurationMs Duration of the harmony in milliseconds (default: 800)
   * @returns Promise that resolves when playback completes
   */
  async playIntervalHarmony(
    baseFrequencyHz: number,
    semitoneSteps: number,
    callbacks: {
      onHarmony?: () => void;
      onComplete?: () => void;
      onClear?: () => void;
    } = {},
    noteDurationMs = 800
  ): Promise<void> {
    await this.resume();

    const { onHarmony, onComplete, onClear } = callbacks;

    if (onHarmony) onHarmony();
    this.playIntervalTogether(baseFrequencyHz, semitoneSteps, noteDurationMs);
    setTimeout(() => {
      if (onClear) onClear();
      if (onComplete) onComplete();
    }, noteDurationMs);
  }

  /**
   * Play an interval both sequentially and then as harmony
   * @param baseFrequencyHz Base frequency in Hz
   * @param semitoneSteps Semitone steps (can be negative for descending)
   * @param callbacks Callbacks for state updates during playback
   * @param noteDurationMs Duration of each note in milliseconds (default: 800)
   * @param gapMs Gap between sequential notes in milliseconds (default: 200)
   * @returns Promise that resolves when playback completes
   */
  async playIntervalBoth(
    baseFrequencyHz: number,
    semitoneSteps: number,
    callbacks: {
      onFirstNote?: () => void;
      onSecondNote?: () => void;
      onHarmony?: () => void;
      onComplete?: () => void;
      onClear?: () => void;
    } = {},
    noteDurationMs = 800,
    gapMs = 200
  ): Promise<void> {
    await this.resume();

    const { onFirstNote, onSecondNote, onHarmony, onComplete, onClear } = callbacks;
    const togetherDuration = noteDurationMs;

    if (onFirstNote) onFirstNote();
    this.playInterval(baseFrequencyHz, semitoneSteps, noteDurationMs, gapMs);

    // First note
    setTimeout(() => {
      if (onClear) onClear();
      // Second note
      setTimeout(() => {
        if (onSecondNote) onSecondNote();
        setTimeout(() => {
          if (onClear) onClear();
          // Both notes together
          setTimeout(() => {
            if (onHarmony) onHarmony();
            this.playIntervalTogether(baseFrequencyHz, semitoneSteps, togetherDuration);
            setTimeout(() => {
              if (onClear) onClear();
              if (onComplete) onComplete();
            }, togetherDuration);
          }, gapMs);
        }, noteDurationMs);
      }, gapMs);
    }, noteDurationMs);
  }

  /**
   * Play an interval with configurable playback mode (dispatcher method)
   * @param baseFrequencyHz Base frequency in Hz
   * @param semitoneSteps Semitone steps (can be negative for descending)
   * @param mode Playback mode: 'sequential', 'harmony', or 'both'
   * @param callbacks Callbacks for state updates during playback
   * @param noteDurationMs Duration of each note in milliseconds (default: 800)
   * @param gapMs Gap between sequential notes in milliseconds (default: 200)
   * @returns Promise that resolves when playback completes
   */
  async playIntervalWithMode(
    baseFrequencyHz: number,
    semitoneSteps: number,
    mode: 'sequential' | 'harmony' | 'both',
    callbacks: {
      onFirstNote?: () => void;
      onSecondNote?: () => void;
      onHarmony?: () => void;
      onComplete?: () => void;
      onClear?: () => void;
    } = {},
    noteDurationMs = 800,
    gapMs = 200
  ): Promise<void> {
    if (mode === 'sequential') {
      return this.playIntervalSequential(baseFrequencyHz, semitoneSteps, callbacks, noteDurationMs, gapMs);
    } else if (mode === 'harmony') {
      return this.playIntervalHarmony(baseFrequencyHz, semitoneSteps, callbacks, noteDurationMs);
    } else {
      return this.playIntervalBoth(baseFrequencyHz, semitoneSteps, callbacks, noteDurationMs, gapMs);
    }
  }

  private scheduleToneAt(freq: number, startTime: number, durationMs: number): void {
    const ctx = this.ensureContext();
    const durationSec = durationMs / 1000;
    const oscillator = ctx.createOscillator();
    const amp = ctx.createGain();

    // Use sine wave for pure fundamental tone
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(freq, startTime);

    // Add low-pass filter to remove any high-frequency artifacts
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 1.1, startTime); // Just above fundamental, filters out 2nd harmonic (2x) and above
    filter.Q.setValueAtTime(0.707, startTime); // Butterworth response for smooth rolloff

    const attack = 0.01;
    const release = 0.05;
    const maxGain = 0.8; // Slightly lower to avoid any clipping
    amp.gain.setValueAtTime(0, startTime);
    amp.gain.linearRampToValueAtTime(maxGain, startTime + attack);
    amp.gain.setValueAtTime(maxGain, startTime + durationSec - release);
    amp.gain.linearRampToValueAtTime(0, startTime + durationSec);

    // Connect: oscillator -> filter -> amp -> masterGain
    oscillator.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain!);
    oscillator.start(startTime);
    oscillator.stop(startTime + durationSec);
  }
}
