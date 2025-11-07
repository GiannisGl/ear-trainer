import { Component, signal, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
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
  readonly currentBaseFrequency = signal<number | null>(null);
  readonly correctAnswer = signal<Interval | null>(null);
  readonly selectedAnswer = signal<Interval | null>(null);
  readonly showResult = signal(false);
  readonly score = signal({ correct: 0, total: 0 });
  readonly firstNoteFrequency = signal<number | null>(null);
  readonly secondNoteFrequency = signal<number | null>(null);
  readonly pitchScaleLines = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  private readonly baseFrequency = 440; // A4
  private readonly minPitch = 200; // Hz - for visualization scaling
  private readonly maxPitch = 880; // Hz - for visualization scaling

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.setupCanvas();
      // Ensure audio context is created
      this.audioService.resume().then(() => {
        this.analyser = this.audioService.getAnalyser();
        this.startWaveformAnimation();
      });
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
    if (!canvas) {
      console.warn('Canvas not found');
      return;
    }

    // Retry getting analyser if not available
    if (!this.analyser) {
      this.analyser = this.audioService.getAnalyser();
    }

    if (!this.analyser) {
      console.warn('Analyser not available');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Canvas context not available');
      return;
    }

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const displayWidth = canvas.width / (window.devicePixelRatio || 1);
    const displayHeight = canvas.height / (window.devicePixelRatio || 1);

    const draw = () => {
      this.animationFrameId = requestAnimationFrame(draw);

      if (!this.analyser || !ctx) return;

      this.analyser.getByteTimeDomainData(dataArray);

      ctx.fillStyle = '#fafafa';
      ctx.fillRect(0, 0, displayWidth, displayHeight);

      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, displayHeight / 2);
      ctx.lineTo(displayWidth, displayHeight / 2);
      ctx.stroke();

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
    };

    draw();
  }

  async playRandomInterval(): Promise<void> {
    if (this.isPlaying() || (this.correctAnswer() && !this.selectedAnswer())) return;

    // Reset state
    this.showResult.set(false);
    this.selectedAnswer.set(null);
    
    // Select random interval
    const randomIndex = Math.floor(Math.random() * this.intervals.length);
    const randomInterval = this.intervals[randomIndex];
    this.correctAnswer.set(randomInterval);
    this.currentInterval.set(randomInterval);
    const randomRange = 2
    const randomSemitoneDifference = Math.floor(Math.random() * randomRange * 2) - randomRange;
    this.currentBaseFrequency.set(this.baseFrequency * Math.pow(2, randomSemitoneDifference / 12));

    await this.playInterval(randomInterval);
  }

  async replayInterval(): Promise<void> {
    if (this.isPlaying() || !this.currentInterval()) return;
    
    await this.playInterval(this.currentInterval()!);
  }

  private async playInterval(interval: Interval): Promise<void> {
    this.isPlaying.set(true);

    // Calculate frequencies
    const firstFreq = this.currentBaseFrequency()!;
    const secondFreq = this.baseFrequency * Math.pow(2, interval.semitones / 12);
    this.firstNoteFrequency.set(firstFreq);
    this.secondNoteFrequency.set(secondFreq);

    await this.audioService.resume();

    this.activeNote.set(1);
    const noteDuration = 800;
    const gap = 200;

    this.audioService.playInterval(
      firstFreq,
      interval.semitones,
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
  }

  getPitchPosition(frequency: number | null): number {
    if (!frequency) return 50; // Default to middle
    // Map frequency to percentage (inverted: higher frequency = higher position)
    const normalized = (frequency - this.minPitch) / (this.maxPitch - this.minPitch);
    return Math.max(5, Math.min(95, 100 - (normalized * 90))); // 5% to 95% range
  }

  getIntervalLineHeight(): number {
    const first = this.firstNoteFrequency();
    const second = this.secondNoteFrequency();
    if (!first || !second) return 0;
    return Math.abs(this.getPitchPosition(second) - this.getPitchPosition(first));
  }

  getIntervalLineBottom(): number {
    const first = this.firstNoteFrequency();
    const second = this.secondNoteFrequency();
    if (!first || !second) return 0;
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
}
