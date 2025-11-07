/**
 * Shared music theory utilities
 */

export interface Interval {
  name: string;
  semitones: number;
}

export const STANDARD_INTERVALS: Interval[] = [
  { name: 'Major 2nd', semitones: 2 },
  { name: 'Major 3rd', semitones: 4 },
  { name: 'Perfect 4th', semitones: 5 },
  { name: 'Perfect 5th', semitones: 7 },
  { name: 'Major 6th', semitones: 9 },
  { name: 'Major 7th', semitones: 11 },
  { name: 'Octave', semitones: 12 },
];

/**
 * Convert semitones to frequency ratio
 */
export function semitonesToFrequencyRatio(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

/**
 * Calculate frequency from base frequency and semitone offset
 */
export function calculateFrequency(baseFrequency: number, semitones: number): number {
  return baseFrequency * semitonesToFrequencyRatio(semitones);
}

