import { Component, signal, inject, HostListener, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Audio } from '../../services/audio';
import { PitchVisualization } from '../../services/pitch-visualization';
import { calculateFrequency } from '../../services/music-utils';

interface Key {
  note: string;
  frequency: number;
  semitones: number;
  keyCode: string;
  isBlack: boolean;
}

@Component({
  selector: 'app-keyboard',
  imports: [CommonModule],
  templateUrl: './keyboard.html',
  styleUrl: './keyboard.scss',
})
export class Keyboard implements AfterViewInit, OnDestroy {
  private audioService = inject(Audio);
  private pitchVisualization = inject(PitchVisualization);
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  private activeOscillators: Map<number, OscillatorNode> = new Map();
  private activeGains: Map<number, GainNode> = new Map();
  private activeFilters: Map<number, BiquadFilterNode> = new Map();

  readonly activeNote = signal<string | null>(null);
  readonly activeSemitones = signal<number | null>(null);
  readonly baseFrequency = 440; // A4
  readonly baseSemitones = 9; // A4 is 9 semitones above C4

  // Keyboard mapping: G, G#, A, A#, B, C, C#, D, D#, E, F, F#, G, G#, A, A#, B, C
  // to keys: ` a z s x c f v g b n j m k , l . /
  // Starting from G (7 semitones above C, so -2 from A4 base)
  readonly keys: Key[] = [
    { note: 'G', frequency: calculateFrequency(this.baseFrequency, -2), semitones: -2, keyCode: '`', isBlack: false },
    { note: 'G#', frequency: calculateFrequency(this.baseFrequency, -1), semitones: -1, keyCode: 'a', isBlack: true },
    { note: 'A', frequency: this.baseFrequency, semitones: 0, keyCode: 'z', isBlack: false },
    { note: 'A#', frequency: calculateFrequency(this.baseFrequency, 1), semitones: 1, keyCode: 's', isBlack: true },
    { note: 'B', frequency: calculateFrequency(this.baseFrequency, 2), semitones: 2, keyCode: 'x', isBlack: false },
    { note: 'C', frequency: calculateFrequency(this.baseFrequency, 3), semitones: 3, keyCode: 'c', isBlack: false },
    { note: 'C#', frequency: calculateFrequency(this.baseFrequency, 4), semitones: 4, keyCode: 'f', isBlack: true },
    { note: 'D', frequency: calculateFrequency(this.baseFrequency, 5), semitones: 5, keyCode: 'v', isBlack: false },
    { note: 'D#', frequency: calculateFrequency(this.baseFrequency, 6), semitones: 6, keyCode: 'g', isBlack: true },
    { note: 'E', frequency: calculateFrequency(this.baseFrequency, 7), semitones: 7, keyCode: 'b', isBlack: false },
    { note: 'F', frequency: calculateFrequency(this.baseFrequency, 8), semitones: 8, keyCode: 'n', isBlack: false },
    { note: 'F#', frequency: calculateFrequency(this.baseFrequency, 9), semitones: 9, keyCode: 'j', isBlack: true },
    { note: 'G', frequency: calculateFrequency(this.baseFrequency, 10), semitones: 10, keyCode: 'm', isBlack: false },
    { note: 'G#', frequency: calculateFrequency(this.baseFrequency, 11), semitones: 11, keyCode: 'k', isBlack: true },
    { note: 'A', frequency: calculateFrequency(this.baseFrequency, 12), semitones: 12, keyCode: ',', isBlack: false },
    { note: 'A#', frequency: calculateFrequency(this.baseFrequency, 13), semitones: 13, keyCode: 'l', isBlack: true },
    { note: 'B', frequency: calculateFrequency(this.baseFrequency, 14), semitones: 14, keyCode: '.', isBlack: false },
    { note: 'C', frequency: calculateFrequency(this.baseFrequency, 15), semitones: 15, keyCode: '/', isBlack: false },
  ];

  private readonly minSemitones = -2;
  private readonly maxSemitones = 15;

  async ngAfterViewInit(): Promise<void> {
    await this.audioService.resume();
    // Initialize audio context for keyboard and ensure it's running
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create master gain node for proper mixing of multiple notes
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0.2; // Lower gain to prevent clipping when multiple notes play
    this.masterGain.connect(this.audioContext.destination);
    
    if (this.audioContext.state !== 'running') {
      await this.audioContext.resume();
    }
    // Pre-warm the audio context to reduce latency
    const silentOscillator = this.audioContext.createOscillator();
    const silentGain = this.audioContext.createGain();
    silentGain.gain.value = 0;
    silentOscillator.connect(silentGain);
    silentGain.connect(this.masterGain);
    silentOscillator.start();
    silentOscillator.stop(this.audioContext.currentTime + 0.001);
  }

  ngOnDestroy(): void {
    // Stop all active notes
    this.stopAllNotes();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    const pressedKey = event.key.toLowerCase();
    // Prevent default to avoid browser shortcuts for all keyboard keys
    const keyboardKeys = ['`', 'a', 'z', 's', 'x', 'c', 'f', 'v', 'g', 'b', 'n', 'j', 'm', 'k', ',', 'l', '.', '/'];
    if (keyboardKeys.includes(pressedKey)) {
      event.preventDefault();
    }

    const key = this.keys.find(k => k.keyCode === pressedKey);
    if (key && !this.activeOscillators.has(key.semitones)) {
      this.playNote(key);
    }
  }

  @HostListener('window:keyup', ['$event'])
  handleKeyUp(event: KeyboardEvent): void {
    const pressedKey = event.key.toLowerCase();
    const key = this.keys.find(k => k.keyCode === pressedKey);
    if (key) {
      this.stopNote(key);
    }
  }

  playNote(key: Key): void {
    if (this.activeOscillators.has(key.semitones)) {
      return; // Already playing
    }

    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      // Create master gain node if it doesn't exist
      if (!this.masterGain) {
        this.masterGain = this.audioContext.createGain();
        this.masterGain.gain.value = 0.2; // Lower gain to prevent clipping when multiple notes play
        this.masterGain.connect(this.audioContext.destination);
      }
    }
    
    const ctx = this.audioContext;
    
    // Ensure context is running (non-blocking for responsiveness)
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {
        // Ignore errors, will retry on next key press
      });
    }

    const oscillator = ctx.createOscillator();
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // Use sine wave for pure fundamental tone
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(key.frequency, ctx.currentTime);

    // Add low-pass filter
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(key.frequency * 1.1, ctx.currentTime);
    filter.Q.setValueAtTime(0.707, ctx.currentTime);

    // Instant envelope for immediate response
    const maxGain = 0.8;
    // Use setValueAtTime for instant response instead of ramp
    amp.gain.setValueAtTime(maxGain, ctx.currentTime);

    // Connect: oscillator -> filter -> amp -> masterGain -> destination
    // Using masterGain ensures proper mixing of multiple notes without interference
    oscillator.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterGain!);

    oscillator.start(ctx.currentTime);

    this.activeOscillators.set(key.semitones, oscillator);
    this.activeGains.set(key.semitones, amp);
    this.activeFilters.set(key.semitones, filter);

    // Update display to show the most recently played note
    this.activeNote.set(key.note);
    this.activeSemitones.set(key.semitones);
  }

  stopNote(key: Key): void {
    const semitones = key.semitones;
    const oscillator = this.activeOscillators.get(semitones);
    const gain = this.activeGains.get(semitones);

    if (oscillator && gain && this.audioContext) {
      const ctx = this.audioContext;
      const release = 0.1; // Longer release time for piano-like sustain
      
      // Release envelope - smooth fade out
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + release);

      // Stop oscillator after release
      setTimeout(() => {
        try {
          oscillator.stop();
        } catch (e) {
          // Oscillator might already be stopped
        }
      }, release * 1000);

      this.activeOscillators.delete(semitones);
      this.activeGains.delete(semitones);
      this.activeFilters.delete(semitones);

      // Update active note display - show the most recently played note that's still active
      if (this.activeSemitones() === semitones) {
        // Find the most recently active note
        const activeSemitonesArray = Array.from(this.activeOscillators.keys());
        if (activeSemitonesArray.length > 0) {
          // Show the last semitones in the map (most recently added)
          const lastSemitones = activeSemitonesArray[activeSemitonesArray.length - 1];
          const lastKey = this.keys.find(k => k.semitones === lastSemitones);
          if (lastKey) {
            this.activeNote.set(lastKey.note);
            this.activeSemitones.set(lastKey.semitones);
          }
        } else {
          this.activeNote.set(null);
          this.activeSemitones.set(null);
        }
      }
    }
  }

  stopAllNotes(): void {
    this.keys.forEach(key => this.stopNote(key));
  }

  getPitchPosition(semitones: number | null): number {
    return this.pitchVisualization.getPosition(semitones, this.minSemitones, this.maxSemitones);
  }

  isKeyActive(key: Key): boolean {
    // Check if this specific key (by semitones) is currently playing
    return this.activeOscillators.has(key.semitones);
  }

  getActiveFrequency(): string {
    const semitones = this.activeSemitones();
    if (semitones === null) return '0.0';
    const key = this.keys.find(k => k.semitones === semitones);
    return key ? key.frequency.toFixed(1) : '0.0';
  }
}

