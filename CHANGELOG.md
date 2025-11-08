# Changelog

All notable changes to this project will be documented in this file.

## [2.3.1] - 2025-11-08

### Added
- Base frequency selector dropdown in interval visualizer
  - Dropdown to select base frequency from C3 to C5 (25 notes)
  - Each option displays note name and frequency (e.g., "A4 (440.0 Hz)")
  - Dropdown is disabled while playing to prevent mid-playback changes
  - Selected frequency is used for all interval calculations and visualizations
  - Spectrum visualization range adapts to selected base frequency
  - Styled to match existing design system

## [2.3.0] - 2025-11-08

### UI Revamp
- WCAG AA compliant color system
  - Created comprehensive CSS variable-based color system
  - All colors meet WCAG AA contrast requirements (4.5:1 for normal text, 3:1 for large text)
  - Primary: #5B6BC6 to #6B4C93 (purple gradient)
  - Secondary: #2E7D32 to #1B5E20 (green)
  - Tertiary: #E65100 to #BF360C (orange)
  - Quaternary: #1565C0 to #0D47A1 (blue)
  - Neutral grays with proper contrast ratios
- Enhanced pitch visualization aesthetics
  - Improved gradients and shadows
  - Smoother transitions with cubic-bezier easing
  - Thicker active lines (7px) with scale transforms
  - Better glow effects and color contrast
- Enhanced spectrum visualization aesthetics
  - Dark gradient background for better depth
  - Multi-stop gradients for frequency bars
  - Glow effects for active bars
  - Rounded bar rendering
- Updated all components with new color system
  - Navigation with backdrop blur effect
  - Buttons with accessible gradients
  - Cards with consistent borders and shadows
  - Forms with updated styling
  - Keyboard with enhanced active states
- Design system improvements
  - CSS variables for colors, spacing, shadows, border radius
  - Consistent spacing scale
  - Unified shadow system
  - Standardized border radius values

## [2.2.1] - 2025-11-08

### Fixed
- TypeScript compiler error in interval visualizer
  - Fixed type assertion for `getByteTimeDomainData` method
  - Changed from generic `Uint8Array` to `Uint8Array<ArrayBuffer>`
  - Updated dataArray creation to explicitly use ArrayBuffer
  - Uses analyser parameter directly for better type safety

## [2.2.0] - 2025-11-07

### Refactored
- Split `playIntervalWithMode` into three specialized methods
  - Extracted `playIntervalSequential()` for sequential playback
  - Extracted `playIntervalHarmony()` for harmony playback
  - Extracted `playIntervalBoth()` for sequential + harmony playback
  - Kept `playIntervalWithMode()` as dispatcher for backward compatibility
  - Improves code organization and maintainability
- Improved code clarity in interval visualizer
  - Renamed `draw` function to `drawFrame` for clearer intent
  - Better reflects the animation loop pattern

## [2.1.1] - 2025-11-07

### Refactored
- Extracted shared services to reduce code duplication
  - Created `music-utils` service with Interval interface and STANDARD_INTERVALS
  - Created `pitch-visualization` service for pitch position calculations
  - Created `spectrum-visualization` service for spectrum canvas rendering
  - All pages now use shared services instead of duplicated code
  - Reduced codebase by ~371 lines while improving maintainability

### Fixed
- Keyboard frequency display now correctly shows frequency for second octave notes
  - Fixed issue where notes in second octave (G and above) showed wrong frequency
  - Now uses semitones instead of note names to identify correct key

## [2.1.0] - 2025-11-07

### Added
- Extended keyboard range with additional C note
  - Added C note mapped to "/" key
  - Keyboard now covers 1.5 octaves (17 semitones) from G to C

### Improved
- Polyphonic support
  - Fixed note tracking to use semitones instead of note names
  - All keys can now play simultaneously without conflicts
  - Multiple notes properly highlighted when playing chords
- Piano-like sustain
  - Increased release time to 0.1 seconds for more natural decay
  - Notes fade out smoothly after key release, simulating piano behavior
- Audio quality
  - Added master gain node for proper mixing of multiple notes
  - Fixed frequency interference when playing multiple notes simultaneously
  - Notes now mix cleanly without phase cancellation or distortion
  - Matches the clean audio quality of interval trainer/visualizer

### Fixed
- Frequency interference when playing multiple notes
  - All oscillators now route through master gain node
  - Prevents phase cancellation and distortion in chords
  - Clean harmony playback matching interval trainer behavior

## [2.0.0] - 2025-11-07

### Added
- Keyboard page (`/keyboard`) for interactive piano-like keyboard
  - Visual piano keyboard with white and black keys matching standard piano layout
  - Extended range covering 1.33 octaves (16 semitones) from G to B
  - Custom key mapping using two lowest rows of QWERTY keyboard
  - Keys mapped: ` a z s x c f v g b n j m k , l . (backtick, a-z, comma, period)
  - Notes mapped: G, G#, A, A#, B, C, C#, D, D#, E, F, F#, G, G#, A, A#, B
  - Real-time pitch visualization showing active note position
  - Polyphonic support - can play multiple notes simultaneously
  - Visual feedback with active key highlighting
  - Frequency display for currently playing note
  - Click or keyboard input to play notes
  - Hold keys to sustain notes with release envelope

### Improved
- Audio responsiveness
  - Instant audio response with zero attack time for immediate feedback
  - Pre-warmed audio context to reduce first-key latency
  - Non-blocking audio context resume for better responsiveness
  - Removed attack envelope delays for snappy keyboard response
- UI stability
  - Fixed layout shifts by removing transform animations
  - Optimized CSS transitions to prevent visual jumps
  - Fixed heights for consistent layout
  - Added `will-change` hints for better animation performance
- Keyboard page layout
  - Reduced padding and margins throughout for better screen fit
  - Compact design that fits on screen without scrolling
  - Reduced pitch visualization height for space efficiency
  - Optimized spacing between elements

### Fixed
- Keyboard highlighting now correctly identifies unique keys by semitones instead of note names
  - Prevents duplicate note names (e.g., B in different octaves) from all highlighting
  - Only the specific key being played is highlighted

## [1.8.0] - 2024-12-19

### Improved
- Pure fundamental tone generation across all pages
  - Added low-pass filter to all tone generation methods
  - Filter cutoff set to 1.1x fundamental frequency to remove harmonics
  - Butterworth filter response (Q = 0.707) for smooth rolloff
  - Reduced gain to 0.8 to prevent clipping artifacts
  - Applies to Pitch Matcher, Interval Trainer, and Interval Visualizer
  - Spectrum visualizer now shows primarily the fundamental frequency with minimal harmonics
  - Cleaner, purer sine wave tones for better pitch training

## [1.7.0] - 2024-12-19

### Added
- Pitch Matcher page for pitch matching training
  - New page accessible via navigation menu and home page
  - Plays random notes within training range (A4 ± 12 semitones)
  - Real-time microphone input for voice/hum/whistle detection
  - Pitch visualization showing target note and user's voice
  - Target note (purple line) stays visible after playback as reference
  - User's voice (green line) updates in real-time during recording
  - Advanced noise filtering to focus on voice/hum/whistle
    - Noise gate threshold to filter background noise
    - Frequency range filtering (80-2000 Hz) for human voice range
    - Fundamental frequency detection to avoid harmonics
    - Local peak detection to filter noise spikes
  - Visual feedback with frequency display for both target and user pitch
  - Instructions and status indicators

### Improved
- Pitch detection algorithm
  - Better noise filtering and background noise rejection
  - More accurate fundamental frequency detection
  - Improved real-time responsiveness

## [1.6.0] - 2024-12-19

### Added
- Reset score button for Interval Trainer
  - Button located next to the score display
  - Resets both correct and total score counts to zero
  - Automatically disabled when there's no score to reset (total === 0)
  - Styled to match existing UI design with hover effects
  - Provides easy way to start fresh training sessions

## [1.5.0] - 2024-12-19

### Added
- Navigation menu for easy page navigation
  - Sticky navigation bar at the top of all pages
  - Brand link ("Ear Trainer") that navigates to home
  - Navigation links: Home, Interval Trainer, Interval Visualizer
  - Active page highlighting with gradient background
  - Responsive design for mobile devices
  - Matches existing UI design with gradient color scheme
- Playback mode selector for Interval Trainer
  - Three playback modes: Sequential Only, Harmony Only, and Sequential + Harmony
  - Radio button interface matching the interval-visualizer design
  - Sequential Only: Plays the two notes separately (no harmony)
  - Harmony Only: Plays both notes together simultaneously
  - Sequential + Harmony: Plays sequential notes first, then harmony (default behavior)
  - Playback mode selector is disabled while playing to prevent mid-playback changes
  - Consistent behavior across both Interval Trainer and Interval Visualizer pages

## [1.4.0] - 2024-12-19

### Added
- Playback mode selector for Interval Visualizer
  - Three playback modes: Sequential Only, Harmony Only, and Sequential + Harmony
  - Radio button interface to choose how intervals are played
  - Sequential Only: Plays the two notes separately (no harmony)
  - Harmony Only: Plays both notes together simultaneously
  - Sequential + Harmony: Plays sequential notes first, then harmony (default behavior)
  - Playback mode selector is disabled while playing to prevent mid-playback changes
  - Styled to match existing UI design with gradient backgrounds and visual feedback

## [1.3.0] - 2024-12-19

### Added
- Enhanced Interval Visualizer page with multiple visualizations
  - Added pitch visualization (semitone-based spacing) to interval-visualizer
  - Added frequency spectrum visualization (logarithmic scale) to interval-visualizer
  - All three visualizations (waveform, pitch, spectrum) displayed side by side
  - Toggle buttons to enable/disable each visualization independently
  - Simultaneous playback (harmony) after sequential notes, matching interval-trainer behavior
  - Visual indicators highlight both notes during harmony playback
  - Waveform visualization shows purple color and "Harmony" text when both notes play together

### Improved
- Interval Visualizer layout and responsiveness
  - All visualizations fit on screen without scrollbars
  - Equal flex distribution ensures all visualizations are visible
  - Better initialization and lifecycle management for all visualizations

## [1.2.0] - 2024-12-19

### Added
- Frequency spectrum visualization with logarithmic scale
  - Real-time audio spectrum analyzer showing frequency content
  - Logarithmic frequency scale for musically meaningful representation
  - Focused on training frequency range (175 Hz - 1109 Hz)
  - Visualization uses 60% of canvas height, centered
- Toggle buttons for visualizations
  - Users can enable/disable pitch visualization independently
  - Users can enable/disable spectrum visualization independently
  - Both visualizations displayed side by side when enabled
- Interval selection sidebar
  - Checkbox list to select which intervals to train
  - Answer buttons automatically adapt to show only selected intervals
  - Training only uses selected intervals for random playback
  - Sticky sidebar that stays visible while scrolling

### Improved
- Spectrum visualization initialization and lifecycle management
  - Proper reinitialization when toggled on/off
  - Better error handling and canvas setup
  - Automatic cleanup when visualization is hidden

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

