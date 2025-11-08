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
  readonly selectedBaseFrequency = signal<number>(440); // A4 as default

  private readonly maxSemitones = 12; // Maximum semitones to display (1 octave)

  // Notes from C3 to C5 (25 notes total)
  readonly availableNotes: Array<{ name: string; frequency: number; semitonesFromA4: number }> = (() => {
    const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const notes: Array<{ name: string; frequency: number; semitonesFromA4: number }> = [];
    const a4Frequency = 440; // A4 reference
    
    // C4 is 9 semitones below A4
    // C3 is 21 semitones below A4 (one octave below C4)
    // C5 is 3 semitones above A4 (one octave above C4)
    
    // Generate notes from C3 to C5
    for (let octave = 3; octave <= 5; octave++) {
      for (let noteIndex = 0; noteIndex < 12; noteIndex++) {
        const noteName = noteNames[noteIndex];
        let semitonesFromA4: number;
        
        if (octave === 3) {
          // C3 to B3: -21 to -10 semitones from A4
          semitonesFromA4 = -21 + noteIndex;
        } else if (octave === 4) {
          // C4 to B4: -9 to +2 semitones from A4
          semitonesFromA4 = -9 + noteIndex;
        } else {
          // C5: +3 semitones from A4
          if (noteIndex === 0) {
            notes.push({
              name: `${noteName}5`,
              frequency: calculateFrequency(a4Frequency, 3),
              semitonesFromA4: 3
            });
            break; // Only add C5, then stop
          }
          continue; // Skip other notes in octave 5
        }
        
        notes.push({
          name: `${noteName}${octave}`,
          frequency: calculateFrequency(a4Frequency, semitonesFromA4),
          semitonesFromA4
        });
      }
    }
    
    return notes;
  })();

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
    const canvas = this.getWaveformCanvas();
    if (!canvas) return;

    const analyser = this.initAnalyser();
    if (!analyser) return;

    const ctx = this.getCanvasContext(canvas);
    if (!ctx) return;

    const { bufferLength, dataArray } = this.prepareDataArray(analyser);
    const { displayWidth, displayHeight, dpr } = this.getDisplayDimensions(canvas);

    this.ensureCanvasSize(canvas, ctx, displayWidth, displayHeight, dpr);

    this.animateWaveform(ctx, analyser, dataArray, bufferLength, displayWidth, displayHeight);
  }

  private animateWaveform(
    ctx: CanvasRenderingContext2D,
    analyser: AnalyserNode,
    dataArray: Uint8Array,
    bufferLength: number,
    displayWidth: number,
    displayHeight: number
  ): void {
    const drawFrame = (): void => {
      if (!this.showWaveformVisualization()) {
        return; // Stop if visualization is hidden
      }
      this.animationFrameId = requestAnimationFrame(drawFrame);

      if (!analyser || !ctx) return;

      analyser.getByteTimeDomainData(dataArray as Uint8Array<ArrayBuffer>);

      this.clearCanvas(ctx, displayWidth, displayHeight);
      this.drawCenterLine(ctx, displayWidth, displayHeight);

      const activeNote = this.activeNote();
      const isActive = activeNote !== null;
      this.setWaveformStrokeStyle(ctx, activeNote, isActive);

      this.drawWaveform(ctx, dataArray, bufferLength, displayWidth, displayHeight);

      if (isActive) {
        this.drawFrequencyText(ctx, activeNote, displayWidth, displayHeight);
      }
    };
    drawFrame();
  }

  // --- Helper Methods ---

  private getWaveformCanvas(): HTMLCanvasElement | null {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) {
      console.warn('Waveform canvas not available');
      return null;
    }
    return canvas;
  }

  private initAnalyser(): AnalyserNode | null {
    if (!this.analyser) {
      this.analyser = this.audioService.getAnalyser();
    }
    if (!this.analyser) {
      console.warn('Analyser not available for waveform');
      return null;
    }
    return this.analyser;
  }

  private getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Could not get 2d context for waveform');
      return null;
    }
    return ctx;
  }

  private prepareDataArray(analyser: AnalyserNode) {
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(new ArrayBuffer(bufferLength));
    return { bufferLength, dataArray };
  }

  private getDisplayDimensions(canvas: HTMLCanvasElement) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const displayWidth = rect.width;
    const displayHeight = rect.height;
    return { displayWidth, displayHeight, dpr };
  }

  private ensureCanvasSize(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    displayWidth: number,
    displayHeight: number,
    dpr: number
  ): void {
    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
      ctx.scale(dpr, dpr);
    }
  }

  private clearCanvas(
    ctx: CanvasRenderingContext2D,
    displayWidth: number,
    displayHeight: number
  ): void {
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, displayWidth, displayHeight);
  }

  private drawCenterLine(
    ctx: CanvasRenderingContext2D,
    displayWidth: number,
    displayHeight: number
  ): void {
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, displayHeight / 2);
    ctx.lineTo(displayWidth, displayHeight / 2);
    ctx.stroke();
  }

  private setWaveformStrokeStyle(
    ctx: CanvasRenderingContext2D,
    activeNote: number | 'both' | null,
    isActive: boolean
  ): void {
    ctx.lineWidth = 3;
    if (isActive) {
      if (activeNote === 'both') {
        ctx.strokeStyle = '#9C27B0';
      } else {
        ctx.strokeStyle = activeNote === 1 ? '#4CAF50' : '#2196F3';
      }
    } else {
      ctx.strokeStyle = '#d0d0d0';
    }
  }

  private drawWaveform(
    ctx: CanvasRenderingContext2D,
    dataArray: Uint8Array,
    bufferLength: number,
    displayWidth: number,
    displayHeight: number
  ): void {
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
  }

  private drawFrequencyText(
    ctx: CanvasRenderingContext2D,
    activeNote: number | 'both' | null,
    displayWidth: number,
    displayHeight: number
  ): void {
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

  private getFrequencyRange(): { min: number; max: number } {
    // For visualizer, use a fixed range based on selected base frequency ± 12 semitones
    const baseFreq = this.selectedBaseFrequency();
    const minFreq = calculateFrequency(baseFreq, -12);
    const maxFreq = calculateFrequency(baseFreq, 12);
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
    const baseFreq = this.selectedBaseFrequency();
    const firstFreq = baseFreq;
    const secondFreq = calculateFrequency(baseFreq, interval.semitones);
    
    this.firstNoteFrequency.set(firstFreq);
    this.secondNoteFrequency.set(secondFreq);
    
    // Store semitone positions for visualization
    // Lower note always at 0 semitones, higher note at interval.semitones
    this.firstNoteSemitones.set(0);
    this.secondNoteSemitones.set(interval.semitones);

    await this.audioService.playIntervalWithMode(
      this.selectedBaseFrequency(),
      interval.semitones,
      this.playbackMode(),
      {
        onFirstNote: () => {
          this.activeNote.set(1);
          this.currentFrequency.set(firstFreq);
        },
        onSecondNote: () => {
          this.activeNote.set(2);
          this.currentFrequency.set(secondFreq);
        },
        onHarmony: () => {
          this.activeNote.set('both');
        },
        onClear: () => {
          this.activeNote.set(null);
          this.currentFrequency.set(null);
        },
        onComplete: () => {
          this.isPlaying.set(false);
        }
      }
    );
  }
}

