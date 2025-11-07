import { Component, signal, computed, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Audio } from '../../services/audio';
import { Interval, STANDARD_INTERVALS, calculateFrequency } from '../../services/music-utils';
import { PitchVisualization } from '../../services/pitch-visualization';
import { SpectrumVisualization } from '../../services/spectrum-visualization';

@Component({
  selector: 'app-interval-trainer',
  imports: [CommonModule],
  templateUrl: './interval-trainer.html',
  styleUrl: './interval-trainer.scss',
})
export class IntervalTrainer implements AfterViewInit, OnDestroy {
  private audioService = inject(Audio);
  private pitchVisualization = inject(PitchVisualization);
  private spectrumVisualization = inject(SpectrumVisualization);
  @ViewChild('spectrumCanvas', { static: false }) spectrumCanvasRef!: ElementRef<HTMLCanvasElement>;
  
  private spectrumCleanup: (() => void) | null = null;

  readonly intervals: Interval[] = STANDARD_INTERVALS;

  readonly isPlaying = signal(false);
  readonly activeNote = signal<1 | 2 | 'both' | null>(null);
  readonly currentInterval = signal<Interval | null>(null);
  readonly currentBaseFrequency = signal<number | null>(null);
  readonly correctAnswer = signal<Interval | null>(null);
  readonly selectedAnswer = signal<Interval | null>(null);
  readonly showResult = signal(false);
  readonly score = signal({ correct: 0, total: 0 });
  readonly firstNoteFrequency = signal<number | null>(null);
  readonly secondNoteFrequency = signal<number | null>(null);
  readonly firstNoteSemitones = signal<number | null>(null);
  readonly secondNoteSemitones = signal<number | null>(null);
  readonly isDescending = signal(false);
  readonly showPitchVisualization = signal(true);
  readonly showSpectrumVisualization = signal(true);
  readonly playbackMode = signal<'sequential' | 'harmony' | 'both'>('both');
  
  // Track which intervals are selected for training (default: all selected)
  readonly selectedIntervals = signal<Set<string>>(
    new Set(this.intervals.map(i => i.name))
  );
  
  // Computed: filtered intervals based on selection
  readonly availableIntervals = computed(() => {
    return this.intervals.filter(i => this.selectedIntervals().has(i.name));
  });

  private readonly baseFrequency = 440; // A4 - reference frequency
  private readonly randomRange = 4; // Semitones to randomize base note (±4 semitones)
  private readonly maxSemitones = 12; // Maximum semitones to display (1 octave)
  
  // Calculate the actual frequency range that could be played
  private getFrequencyRange(): { min: number; max: number } {
    // Minimum: lowest base (-4 semitones) with descending interval (-12 semitones)
    const minBase = calculateFrequency(this.baseFrequency, -this.randomRange);
    const minFreq = calculateFrequency(minBase, -this.maxSemitones);
    
    // Maximum: highest base (+4 semitones) with ascending interval (+12 semitones)
    const maxBase = calculateFrequency(this.baseFrequency, this.randomRange);
    const maxFreq = calculateFrequency(maxBase, this.maxSemitones);
    
    return { min: minFreq, max: maxFreq };
  }

  ngAfterViewInit(): void {
    // Use setTimeout to ensure ViewChild is ready
    setTimeout(() => {
      if (this.showSpectrumVisualization()) {
        this.setupSpectrumVisualization();
      }
    }, 0);
    
    // Watch for changes to showSpectrumVisualization and reinitialize if needed
    effect(() => {
      const isVisible = this.showSpectrumVisualization();
      if (isVisible) {
        // Wait for the view to update and DOM to render
        setTimeout(() => {
          if (this.spectrumCanvasRef?.nativeElement) {
            this.setupSpectrumVisualization();
          }
        }, 100);
      } else {
        // Stop animation when hidden
        if (this.spectrumCleanup) {
          this.spectrumCleanup();
          this.spectrumCleanup = null;
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.spectrumCleanup) {
      this.spectrumCleanup();
      this.spectrumCleanup = null;
    }
  }

  private setupSpectrumVisualization(): void {
    // Clean up existing visualization if any
    if (this.spectrumCleanup) {
      this.spectrumCleanup();
      this.spectrumCleanup = null;
    }
    
    if (!this.spectrumCanvasRef?.nativeElement) {
      console.warn('Spectrum canvas ref not available');
      return;
    }

    const canvas = this.spectrumCanvasRef.nativeElement;
    const freqRange = this.getFrequencyRange();
    
    this.spectrumCleanup = this.spectrumVisualization.setup(canvas, {
      minFrequency: freqRange.min,
      maxFrequency: freqRange.max,
      visualizationHeightPercent: 0.6
    });
  }

  async playRandomInterval(): Promise<void> {
    if (this.isPlaying() || (this.correctAnswer() && !this.selectedAnswer())) return;
    
    // Check if any intervals are selected
    const available = this.availableIntervals();
    if (available.length === 0) {
      alert('Please select at least one interval to train.');
      return;
    }

    // Reset state
    this.showResult.set(false);
    this.selectedAnswer.set(null);
    
    // Select random interval from available (selected) intervals
    const randomIndex = Math.floor(Math.random() * available.length);
    const randomInterval = available[randomIndex];
    this.correctAnswer.set(randomInterval);
    this.currentInterval.set(randomInterval);
    
    // Randomize base frequency (±4 semitones from A4)
    const randomSemitoneDifference = Math.floor(Math.random() * (this.randomRange * 2 + 1)) - this.randomRange;
    const randomBaseFreq = calculateFrequency(this.baseFrequency, randomSemitoneDifference);
    this.currentBaseFrequency.set(randomBaseFreq);
    
    // Randomly choose ascending or descending interval
    const isDescending = Math.random() < 0.5;
    this.isDescending.set(isDescending);

    await this.playInterval(randomInterval, isDescending);
  }

  async replayInterval(): Promise<void> {
    if (this.isPlaying() || !this.currentInterval()) return;
    
    await this.playInterval(this.currentInterval()!, this.isDescending());
  }

  private async playInterval(interval: Interval, descending: boolean): Promise<void> {
    this.isPlaying.set(true);

    // Calculate frequencies using randomized base frequency
    const baseFreq = this.currentBaseFrequency()!;
    const semitones = descending ? -interval.semitones : interval.semitones;
    const secondFreq = calculateFrequency(baseFreq, semitones);
    
    // Store actual playback frequencies
    this.firstNoteFrequency.set(baseFreq);
    this.secondNoteFrequency.set(secondFreq);
    
    // Store semitone positions for visualization
    // Lower note always at 0 semitones, higher note at interval.semitones
    // This ensures visual spacing is proportional to semitone distance
    if (baseFreq < secondFreq) {
      this.firstNoteSemitones.set(0);
      this.secondNoteSemitones.set(interval.semitones);
    } else {
      this.firstNoteSemitones.set(interval.semitones);
      this.secondNoteSemitones.set(0);
    }

    await this.audioService.resume();

    const noteDuration = 800;
    const gap = 200;
    const mode = this.playbackMode();

    if (mode === 'sequential') {
      // Play only the two notes separately
      this.activeNote.set(1);
      
      this.audioService.playInterval(
        baseFreq,
        semitones,
        noteDuration,
        gap
      );

      setTimeout(() => {
        this.activeNote.set(null);
        setTimeout(() => {
          this.activeNote.set(2);
          setTimeout(() => {
            this.activeNote.set(null);
            this.isPlaying.set(false);
          }, noteDuration);
        }, gap);
      }, noteDuration);
    } else if (mode === 'harmony') {
      // Play only the harmony
      this.activeNote.set('both');
      this.audioService.playIntervalTogether(
        baseFreq,
        semitones,
        noteDuration
      );
      setTimeout(() => {
        this.activeNote.set(null);
        this.isPlaying.set(false);
      }, noteDuration);
    } else {
      // Play both: first sequential, then harmony (current behavior)
      this.activeNote.set(1);
      const togetherDuration = 800;

      this.audioService.playInterval(
        baseFreq,
        semitones,
        noteDuration,
        gap
      );

      // First note
      setTimeout(() => {
        this.activeNote.set(null);
        // Second note
        setTimeout(() => {
          this.activeNote.set(2);
          setTimeout(() => {
            this.activeNote.set(null);
            // Both notes together
            setTimeout(() => {
              this.activeNote.set('both');
              this.audioService.playIntervalTogether(
                baseFreq,
                semitones,
                togetherDuration
              );
              setTimeout(() => {
                this.activeNote.set(null);
                this.isPlaying.set(false);
              }, togetherDuration);
            }, gap);
          }, noteDuration);
        }, gap);
      }, noteDuration);
    }
  }

  getPitchPosition(semitones: number | null): number {
    return this.pitchVisualization.getPosition(semitones, 0, this.maxSemitones);
  }

  getIntervalLineHeight(): number {
    return this.pitchVisualization.getIntervalLineHeight(
      this.firstNoteSemitones(),
      this.secondNoteSemitones(),
      0,
      this.maxSemitones
    );
  }

  getIntervalLineBottom(): number {
    return this.pitchVisualization.getIntervalLineBottom(
      this.firstNoteSemitones(),
      this.secondNoteSemitones(),
      0,
      this.maxSemitones
    );
  }

  selectAnswer(interval: Interval): void {
    if (this.showResult() || !this.correctAnswer()) return;

    this.selectedAnswer.set(interval);
    this.showResult.set(true);
    
    const currentScore = this.score();
    this.score.set({
      correct: currentScore.correct + (interval === this.correctAnswer() ? 1 : 0),
      total: currentScore.total + 1
    });
  }

  isCorrect(interval: Interval): boolean {
    return this.showResult() && interval === this.correctAnswer();
  }

  isWrong(interval: Interval): boolean {
    return this.showResult() && interval === this.selectedAnswer() && interval !== this.correctAnswer();
  }

  toggleInterval(intervalName: string): void {
    const current = new Set(this.selectedIntervals());
    if (current.has(intervalName)) {
      current.delete(intervalName);
    } else {
      current.add(intervalName);
    }
    this.selectedIntervals.set(current);
  }

  isIntervalSelected(intervalName: string): boolean {
    return this.selectedIntervals().has(intervalName);
  }

  resetScore(): void {
    this.score.set({ correct: 0, total: 0 });
  }
}
