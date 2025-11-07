import { Injectable } from '@angular/core';

/**
 * Service for pitch visualization calculations
 */
@Injectable({
  providedIn: 'root',
})
export class PitchVisualization {
  /**
   * Calculate the vertical position (as CSS bottom percentage) for a given semitone value
   * @param semitones The semitone value (null for default middle position)
   * @param minSemitones Minimum semitone value in the range
   * @param maxSemitones Maximum semitone value in the range
   * @returns CSS bottom percentage (5-95%)
   */
  getPosition(semitones: number | null, minSemitones: number, maxSemitones: number): number {
    if (semitones === null) return 50; // Default to middle
    
    // Map semitones to percentage: higher semitones = higher bottom % = higher on screen
    // CSS bottom: higher % = higher position on screen
    const normalized = (semitones - minSemitones) / (maxSemitones - minSemitones);
    return Math.max(5, Math.min(95, 5 + (normalized * 90)));
  }

  /**
   * Calculate the height of an interval line between two semitone positions
   */
  getIntervalLineHeight(
    firstSemitones: number | null,
    secondSemitones: number | null,
    minSemitones: number,
    maxSemitones: number
  ): number {
    if (firstSemitones === null || secondSemitones === null) return 0;
    return Math.abs(
      this.getPosition(secondSemitones, minSemitones, maxSemitones) -
      this.getPosition(firstSemitones, minSemitones, maxSemitones)
    );
  }

  /**
   * Calculate the bottom position of an interval line (the lower of the two notes)
   */
  getIntervalLineBottom(
    firstSemitones: number | null,
    secondSemitones: number | null,
    minSemitones: number,
    maxSemitones: number
  ): number {
    if (firstSemitones === null || secondSemitones === null) return 0;
    return Math.min(
      this.getPosition(firstSemitones, minSemitones, maxSemitones),
      this.getPosition(secondSemitones, minSemitones, maxSemitones)
    );
  }
}

