# Changelog

All notable changes to this project will be documented in this file.

## [1.1.0] - 2024-12-19

### Added
- Simultaneous playback of both notes after sequential playback
  - After playing the two notes separately, both notes now play together as a harmony
  - Helps users hear the interval as a chord and better understand the harmonic relationship
  - Visual indicators highlight both notes during simultaneous playback

## [1.0.0] - 2024-12-19

### Added
- Initial release of the Ear Trainer web application
- Angular-based interval training quiz with visual pitch visualization
- Interval Trainer page (`/interval-trainer`) featuring:
  - Random interval playback with randomized base notes
  - Support for both ascending and descending intervals
  - Visual pitch-distance representation using horizontal lines
  - Semitone-based spacing for consistent visual feedback
  - Answer selection interface with score tracking
  - Replay functionality to rehear intervals
- Interval Visualizer page (`/interval-visualizer`) for exploring intervals with waveform visualization
- Audio service using Web Audio API for tone generation
- Support for major intervals (2nd, 3rd, 6th, 7th), perfect intervals (4th, 5th), and octave

### Features
- **Visual Cue System**: Pitch visualization with horizontal lines showing relative note positions
- **Semitone-Based Spacing**: Visual distance accurately represents semitone intervals (e.g., Major 2nd = 2 steps, Major 3rd = 4 steps)
- **Randomized Training**: Base notes randomized within ±4 semitones from A4 for varied practice
- **Bidirectional Intervals**: Randomly plays intervals both ascending and descending
- **Score Tracking**: Tracks correct answers and total attempts
- **Clean UI**: Minimal visualization design that encourages audio-based learning without visual crutches

