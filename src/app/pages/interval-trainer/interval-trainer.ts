import { Component, signal, inject } from '@angular/core';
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
export class IntervalTrainer {
  private audioService = inject(Audio);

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

  private readonly baseFrequency = 440; // A4 - reference frequency
  private readonly randomRange = 4; // Semitones to randomize base note (±4 semitones)
  private readonly maxSemitones = 12; // Maximum semitones to display (1 octave)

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

    this.activeNote.set(1);
    const noteDuration = 800;
    const gap = 200;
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
}
