import { Component, signal, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Audio } from '../../services/audio';

interface Interval {
  name: string;
  semitones: number;
}

@Component({
  selector: 'app-interval-visualizer',
  imports: [CommonModule],
  templateUrl: './interval-visualizer.html',
  styleUrl: './interval-visualizer.scss',
})
export class IntervalVisualizer implements AfterViewInit, OnDestroy {
  private audioService = inject(Audio);
  @ViewChild('waveformCanvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;
  
  private animationFrameId: number | null = null;
  private analyser: AnalyserNode | null = null;
  private resizeHandler?: () => void;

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
  readonly activeNote = signal<1 | 2 | null>(null);
  readonly currentInterval = signal<Interval | null>(null);
  readonly currentFrequency = signal<number | null>(null);
  readonly firstNoteFrequency = signal<number | null>(null);
  readonly secondNoteFrequency = signal<number | null>(null);

  private readonly baseFrequency = 440; // A4

  ngAfterViewInit(): void {
    // Wait a tick for view to be fully initialized
    setTimeout(() => {
      this.setupCanvas();
      this.analyser = this.audioService.getAnalyser();
      this.startWaveformAnimation();
    }, 0);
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
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
  }

  private startWaveformAnimation(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas || !this.analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    // Get display dimensions (accounting for device pixel ratio)
    const displayWidth = canvas.width / (window.devicePixelRatio || 1);
    const displayHeight = canvas.height / (window.devicePixelRatio || 1);

    const draw = () => {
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
      const isActive = this.activeNote() !== null;
      
      if (isActive) {
        ctx.strokeStyle = this.activeNote() === 1 ? '#4CAF50' : '#2196F3';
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
      if (isActive && this.currentFrequency()) {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${this.currentFrequency()!.toFixed(1)} Hz`,
          displayWidth / 2,
          displayHeight - 30
        );
        
        ctx.font = '14px sans-serif';
        ctx.fillText(
          this.activeNote() === 1 ? 'First Note' : 'Second Note',
          displayWidth / 2,
          displayHeight - 10
        );
      }
    };

    draw();
  }

  async playInterval(interval: Interval): Promise<void> {
    if (this.isPlaying()) return;

    this.isPlaying.set(true);
    this.currentInterval.set(interval);

    // Calculate frequencies
    const firstFreq = this.baseFrequency;
    const secondFreq = this.baseFrequency * Math.pow(2, interval.semitones / 12);
    
    this.firstNoteFrequency.set(firstFreq);
    this.secondNoteFrequency.set(secondFreq);

    await this.audioService.resume();

    // Visual cue for first note
    this.activeNote.set(1);
    this.currentFrequency.set(firstFreq);
    const noteDuration = 800;
    const gap = 200;

    // Play the interval
    this.audioService.playInterval(
      this.baseFrequency,
      interval.semitones,
      noteDuration,
      gap
    );

    // Visual cue timing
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
  }
}

