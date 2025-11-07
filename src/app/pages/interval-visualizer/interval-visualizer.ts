import { Component, signal, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Audio } from '../../services/audio';
import { Interval, STANDARD_INTERVALS, calculateFrequency } from '../../services/music-utils';
import { PitchVisualization } from '../../services/pitch-visualization';
import { SpectrumVisualization } from '../../services/spectrum-visualization';

@Component({
  selector: 'app-interval-visualizer',
  imports: [CommonModule],
  templateUrl: './interval-visualizer.html',
  styleUrl: './interval-visualizer.scss',
})
export class IntervalVisualizer implements AfterViewInit, OnDestroy {
  private audioService = inject(Audio);
  private pitchVisualization = inject(PitchVisualization);
  private spectrumVisualization = inject(SpectrumVisualization);
  @ViewChild('waveformCanvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('spectrumCanvas', { static: false }) spectrumCanvasRef!: ElementRef<HTMLCanvasElement>;
  
  private animationFrameId: number | null = null;
  private analyser: AnalyserNode | null = null;
  private resizeHandler?: () => void;
  private spectrumCleanup: (() => void) | null = null;

  readonly intervals: Interval[] = STANDARD_INTERVALS;

  readonly isPlaying = signal(false);
  readonly activeNote = signal<1 | 2 | 'both' | null>(null);
  readonly currentInterval = signal<Interval | null>(null);
  readonly currentFrequency = signal<number | null>(null);
  readonly firstNoteFrequency = signal<number | null>(null);
  readonly secondNoteFrequency = signal<number | null>(null);
  readonly firstNoteSemitones = signal<number | null>(null);
  readonly secondNoteSemitones = signal<number | null>(null);
  readonly showWaveformVisualization = signal(true);
  readonly showPitchVisualization = signal(true);
  readonly showSpectrumVisualization = signal(true);
  readonly playbackMode = signal<'sequential' | 'harmony' | 'both'>('both');

  private readonly baseFrequency = 440; // A4
  private readonly maxSemitones = 12; // Maximum semitones to display (1 octave)

  ngAfterViewInit(): void {
    // Initialize audio context first
    this.audioService.resume().then(() => {
      // Wait a tick for view to be fully initialized
      setTimeout(() => {
        if (this.showWaveformVisualization() && this.canvasRef?.nativeElement) {
          this.setupCanvas();
          this.analyser = this.audioService.getAnalyser();
          this.startWaveformAnimation();
        }
        if (this.showSpectrumVisualization() && this.spectrumCanvasRef?.nativeElement) {
          this.setupSpectrumVisualization();
        }
      }, 100);
    });
    
    // Watch for changes to visualizations and reinitialize if needed
    effect(() => {
      const showWaveform = this.showWaveformVisualization();
      const showSpectrum = this.showSpectrumVisualization();
      
      if (showWaveform) {
        setTimeout(() => {
          if (this.canvasRef?.nativeElement && !this.animationFrameId) {
            this.setupCanvas();
            this.analyser = this.audioService.getAnalyser();
            this.startWaveformAnimation();
          }
        }, 100);
      } else {
        if (this.animationFrameId !== null) {
          cancelAnimationFrame(this.animationFrameId);
          this.animationFrameId = null;
        }
      }
      
      if (showSpectrum) {
        setTimeout(() => {
          if (this.spectrumCanvasRef?.nativeElement && !this.spectrumCleanup) {
            this.setupSpectrumVisualization();
          }
        }, 100);
      } else {
        if (this.spectrumCleanup) {
          this.spectrumCleanup();
          this.spectrumCleanup = null;
        }
      }
    });
  }

  private setupCanvas(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    
    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = 200 * dpr;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
    };
    
    updateCanvasSize();
    
    // Handle window resize
    this.resizeHandler = updateCanvasSize;
    window.addEventListener('resize', this.resizeHandler);
  }

  ngOnDestroy(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.spectrumCleanup) {
      this.spectrumCleanup();
      this.spectrumCleanup = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
  }

  private startWaveformAnimation(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) {
      console.warn('Waveform canvas not available');
      return;
    }
    
    // Ensure analyser is available
    if (!this.analyser) {
      this.analyser = this.audioService.getAnalyser();
    }
    
    if (!this.analyser) {
      console.warn('Analyser not available for waveform');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Could not get 2d context for waveform');
      return;
    }

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    // Get display dimensions (accounting for device pixel ratio)
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const displayWidth = rect.width;
    const displayHeight = rect.height;
    
    // Set canvas size if not already set
    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
      ctx.scale(dpr, dpr);
    }

    const draw = () => {
      if (!this.showWaveformVisualization()) {
        return; // Stop if visualization is hidden
      }
      this.animationFrameId = requestAnimationFrame(draw);

      if (!this.analyser || !ctx) return;

      this.analyser.getByteTimeDomainData(dataArray);

      // Clear canvas
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(0, 0, displayWidth, displayHeight);

      // Draw center line
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, displayHeight / 2);
      ctx.lineTo(displayWidth, displayHeight / 2);
      ctx.stroke();

      // Draw waveform
      ctx.lineWidth = 3;
      const activeNote = this.activeNote();
      const isActive = activeNote !== null;
      
      if (isActive) {
        if (activeNote === 'both') {
          // Use a gradient or mix color for both notes
          ctx.strokeStyle = '#9C27B0'; // Purple for harmony
        } else {
          ctx.strokeStyle = activeNote === 1 ? '#4CAF50' : '#2196F3';
        }
      } else {
        ctx.strokeStyle = '#d0d0d0';
      }

      ctx.beginPath();

      const sliceWidth = displayWidth / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * displayHeight) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(displayWidth, displayHeight / 2);
      ctx.stroke();

      // Draw frequency text if active
      if (isActive) {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        
        if (activeNote === 'both') {
          ctx.fillText(
            'Harmony',
            displayWidth / 2,
            displayHeight - 30
          );
          ctx.font = '14px sans-serif';
          ctx.fillText(
            `${this.firstNoteFrequency()?.toFixed(1)} Hz + ${this.secondNoteFrequency()?.toFixed(1)} Hz`,
            displayWidth / 2,
            displayHeight - 10
          );
        } else if (this.currentFrequency()) {
          ctx.fillText(
            `${this.currentFrequency()!.toFixed(1)} Hz`,
            displayWidth / 2,
            displayHeight - 30
          );
          
          ctx.font = '14px sans-serif';
          ctx.fillText(
            activeNote === 1 ? 'First Note' : 'Second Note',
            displayWidth / 2,
            displayHeight - 10
          );
        }
      }
    };

    draw();
  }

  private getFrequencyRange(): { min: number; max: number } {
    // For visualizer, use a fixed range based on A4 ± 12 semitones
    const minFreq = calculateFrequency(this.baseFrequency, -12);
    const maxFreq = calculateFrequency(this.baseFrequency, 12);
    return { min: minFreq, max: maxFreq };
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

  async playInterval(interval: Interval): Promise<void> {
    if (this.isPlaying()) return;

    this.isPlaying.set(true);
    this.currentInterval.set(interval);

    // Calculate frequencies
    const firstFreq = this.baseFrequency;
    const secondFreq = calculateFrequency(this.baseFrequency, interval.semitones);
    
    this.firstNoteFrequency.set(firstFreq);
    this.secondNoteFrequency.set(secondFreq);
    
    // Store semitone positions for visualization
    // Lower note always at 0 semitones, higher note at interval.semitones
    this.firstNoteSemitones.set(0);
    this.secondNoteSemitones.set(interval.semitones);

    await this.audioService.resume();

    const noteDuration = 800;
    const gap = 200;
    const mode = this.playbackMode();

    if (mode === 'sequential') {
      // Play only the two notes separately
      this.activeNote.set(1);
      this.currentFrequency.set(firstFreq);
      
      this.audioService.playInterval(
        this.baseFrequency,
        interval.semitones,
        noteDuration,
        gap
      );

      setTimeout(() => {
        this.activeNote.set(null);
        this.currentFrequency.set(null);
        setTimeout(() => {
          this.activeNote.set(2);
          this.currentFrequency.set(secondFreq);
          setTimeout(() => {
            this.activeNote.set(null);
            this.currentFrequency.set(null);
            this.isPlaying.set(false);
          }, noteDuration);
        }, gap);
      }, noteDuration);
    } else if (mode === 'harmony') {
      // Play only the harmony
      this.activeNote.set('both');
      this.audioService.playIntervalTogether(
        this.baseFrequency,
        interval.semitones,
        noteDuration
      );
      setTimeout(() => {
        this.activeNote.set(null);
        this.currentFrequency.set(null);
        this.isPlaying.set(false);
      }, noteDuration);
    } else {
      // Play both: first sequential, then harmony (current behavior)
      this.activeNote.set(1);
      this.currentFrequency.set(firstFreq);
      
      this.audioService.playInterval(
        this.baseFrequency,
        interval.semitones,
        noteDuration,
        gap
      );

      const togetherDuration = 800;
      
      // First note
      setTimeout(() => {
        this.activeNote.set(null);
        this.currentFrequency.set(null);
        // Second note
        setTimeout(() => {
          this.activeNote.set(2);
          this.currentFrequency.set(secondFreq);
          setTimeout(() => {
            this.activeNote.set(null);
            this.currentFrequency.set(null);
            // Both notes together
            setTimeout(() => {
              this.activeNote.set('both');
              this.audioService.playIntervalTogether(
                this.baseFrequency,
                interval.semitones,
                togetherDuration
              );
              setTimeout(() => {
                this.activeNote.set(null);
                this.currentFrequency.set(null);
                this.isPlaying.set(false);
              }, togetherDuration);
            }, gap);
          }, noteDuration);
        }, gap);
      }, noteDuration);
    }
  }
}

