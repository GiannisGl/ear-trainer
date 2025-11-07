import { Component, signal, computed, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Audio } from '../../services/audio';

interface Interval {
  name: string;
  semitones: number;
}

@Component({
  selector: 'app-interval-trainer',
  imports: [CommonModule],
  templateUrl: './interval-trainer.html',
  styleUrl: './interval-trainer.scss',
})
export class IntervalTrainer implements AfterViewInit, OnDestroy {
  private audioService = inject(Audio);
  @ViewChild('spectrumCanvas', { static: false }) spectrumCanvasRef!: ElementRef<HTMLCanvasElement>;
  
  private animationFrameId: number | null = null;
  private analyser: AnalyserNode | null = null;
  private resizeHandler: (() => void) | null = null;

  readonly intervals: Interval[] = [
    { name: 'Major 2nd', semitones: 2 },
    { name: 'Major 3rd', semitones: 4 },
    { name: 'Perfect 4th', semitones: 5 },
    { name: 'Perfect 5th', semitones: 7 },
    { name: 'Major 6th', semitones: 9 },
    { name: 'Major 7th', semitones: 11 },
    { name: 'Octave', semitones: 12 },
  ];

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
    const minBase = this.baseFrequency * Math.pow(2, -this.randomRange / 12);
    const minFreq = minBase * Math.pow(2, -this.maxSemitones / 12);
    
    // Maximum: highest base (+4 semitones) with ascending interval (+12 semitones)
    const maxBase = this.baseFrequency * Math.pow(2, this.randomRange / 12);
    const maxFreq = maxBase * Math.pow(2, this.maxSemitones / 12);
    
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
        if (this.animationFrameId !== null) {
          cancelAnimationFrame(this.animationFrameId);
          this.animationFrameId = null;
        }
        this.analyser = null; // Reset analyser so it reinitializes when shown again
      }
    });
  }

  ngOnDestroy(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
  }

  private setupSpectrumVisualization(): void {
    // Clean up existing animation if any
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    if (!this.spectrumCanvasRef) {
      console.warn('Spectrum canvas ref not available');
      return;
    }

    const canvas = this.spectrumCanvasRef.nativeElement;
    if (!canvas) {
      console.warn('Canvas element not available');
      return;
    }
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Could not get 2d context');
      return;
    }

    // Ensure audio context is initialized
    this.audioService.resume().then(() => {
      this.analyser = this.audioService.getAnalyser();
      if (!this.analyser) {
        console.warn('Analyser not available');
        return;
      }

      // Set canvas size to match display size
      let canvasWidth = 0;
      let canvasHeight = 0;
      const visualizationHeightPercent = 0.6; // 60% of canvas height
      
      const resizeCanvas = () => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          // Canvas not yet rendered, try again later
          setTimeout(resizeCanvas, 100);
          return;
        }
        const dpr = window.devicePixelRatio || 1;
        canvasWidth = rect.width;
        canvasHeight = rect.height;
        
        // Set actual canvas size accounting for device pixel ratio
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;
        
        // Scale context to match device pixel ratio
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
      };

      resizeCanvas();
      this.resizeHandler = resizeCanvas;
      window.addEventListener('resize', this.resizeHandler);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      // Get the audio context sample rate and calculate frequency range
      const sampleRate = this.audioService.getSampleRate();
      const frequencyResolution = sampleRate / (this.analyser.fftSize || 2048);
      
      // Get the training frequency range
      const freqRange = this.getFrequencyRange();
      
      // Helper function to convert frequency to bin index
      const frequencyToBin = (freq: number): number => {
        return Math.floor(freq / frequencyResolution);
      };
      
      // Helper function to convert bin index to frequency
      const binToFrequency = (bin: number): number => {
        return bin * frequencyResolution;
      };
      
      // Calculate log range for logarithmic scale
      const logMin = Math.log2(freqRange.min);
      const logMax = Math.log2(freqRange.max);
      const logRange = logMax - logMin;

      const draw = () => {
        if (!this.analyser || !ctx) return;

        this.animationFrameId = requestAnimationFrame(draw);

        // Update canvas size if needed
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && (rect.width !== canvasWidth || rect.height !== canvasHeight)) {
          resizeCanvas();
        }

        if (canvasWidth === 0 || canvasHeight === 0) {
          return; // Canvas not ready yet
        }

        this.analyser.getByteFrequencyData(dataArray);

        // Clear canvas
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Calculate visualization area (60% of height, centered)
        const vizHeight = canvasHeight * visualizationHeightPercent;
        const vizTop = (canvasHeight - vizHeight) / 2;
        const vizBottom = vizTop + vizHeight;

        // Draw frequency bars using logarithmic scale
        const barCount = 256; // Number of bars to draw
        const barWidth = canvasWidth / barCount;
        let x = 0;

        for (let i = 0; i < barCount; i++) {
          // Map bar position (0 to 1) to logarithmic frequency
          const logPosition = logMin + (i / barCount) * logRange;
          const frequency = Math.pow(2, logPosition);
          
          // Find the bin index for this frequency
          const binIndex = Math.min(bufferLength - 1, Math.max(0, frequencyToBin(frequency)));
          const value = dataArray[binIndex] || 0;
          
          // Map value (0-255) to visualization height (60% of canvas)
          const barHeight = (value / 255) * vizHeight;

          if (barHeight > 1) { // Only draw if bar is at least 1px tall
            // Create gradient for each bar
            const barTop = vizBottom - barHeight;
            const gradient = ctx.createLinearGradient(0, barTop, 0, vizBottom);
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, barTop, barWidth - 1, barHeight);
          }

          x += barWidth;
        }
      };

      draw();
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
    const randomBaseFreq = this.baseFrequency * Math.pow(2, randomSemitoneDifference / 12);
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
    const secondFreq = baseFreq * Math.pow(2, semitones / 12);
    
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
    if (semitones === null) return 50; // Default to middle
    // Map semitones to percentage: higher semitones = higher bottom % = higher on screen
    // CSS bottom: higher % = higher position on screen
    // Normalize to 0-12 semitone range, map to 5-95% range
    const normalized = semitones / this.maxSemitones;
    return Math.max(5, Math.min(95, 5 + (normalized * 90))); // Higher semitones = higher bottom % = higher position
  }

  getIntervalLineHeight(): number {
    const first = this.firstNoteSemitones();
    const second = this.secondNoteSemitones();
    if (first === null || second === null) return 0;
    return Math.abs(this.getPitchPosition(second) - this.getPitchPosition(first));
  }

  getIntervalLineBottom(): number {
    const first = this.firstNoteSemitones();
    const second = this.secondNoteSemitones();
    if (first === null || second === null) return 0;
    return Math.min(this.getPitchPosition(first), this.getPitchPosition(second));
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
