# Interval Trainer - Requirements Documentation

## Overview

The Interval Trainer is a quiz-based ear training application that helps users learn to identify musical intervals by ear. Users listen to randomly played intervals and select the correct answer from a list of options.

**Route**: `/interval-trainer`

**Version**: 2.3.1

**Last Updated**: 2025-11-08

---

## Functional Requirements

### FR-1: Page Initialization

**FR-1.1**: The page must load successfully at the `/interval-trainer` route.

**FR-1.2**: The page must display the heading "Interval Trainer".

**FR-1.3**: Initial state must be properly initialized:
- Score must display as "0 / 0"
- Reset Score button must be disabled (when score.total === 0)
- Play Random Interval button must be enabled
- Replay button must not be visible initially
- Result message must not be visible initially

**FR-1.4**: All interval answer buttons must be present and visible.

**FR-1.5**: Answer buttons must be disabled initially (before any interval is played).

---

### FR-2: Score Tracking

**FR-2.1**: The application must track user score with two values:
- `correct`: Number of correct answers
- `total`: Total number of attempts

**FR-2.2**: Score must be displayed in the format: "correct / total" (e.g., "3 / 5").

**FR-2.3**: Score must persist during the session (until page refresh or reset).

**FR-2.4**: Score must increment after each answer selection:
- `total` must increment by 1
- `correct` must increment by 1 if answer is correct, otherwise remain unchanged

**FR-2.5**: Reset Score button must:
- Be disabled when `score.total === 0`
- Be enabled when `score.total > 0`
- Reset both `correct` and `total` to 0 when clicked
- Become disabled again after reset if score is 0/0

---

### FR-3: Random Interval Playback

**FR-3.1**: The application must support playing random intervals.

**FR-3.2**: "Play Random Interval" button must:
- Be enabled initially
- Be disabled during playback
- Show "Playing..." text during playback
- Show "Play Random Interval" text when not playing
- Be disabled after an answer is selected until a new interval is played
- Re-enable after playback completes

**FR-3.3**: Random interval selection must:
- Select from only the intervals that are currently selected in the sidebar
- If no intervals are selected, show an alert: "Please select at least one interval to train."
- Store the selected interval as the `correctAnswer`

**FR-3.4**: Base frequency randomization must:
- Use A4 (440 Hz) as the reference frequency
- Randomize base frequency within ±4 semitones from A4
- Store the randomized base frequency

**FR-3.5**: Interval direction randomization must:
- Randomly choose ascending or descending interval (50% probability each)
- Store the direction (ascending/descending)

**FR-3.6**: Playback must use the selected playback mode (see FR-6).

**FR-3.7**: During playback:
- `isPlaying` signal must be `true`
- `currentInterval` must be set to the selected interval
- `currentBaseFrequency` must be set to the randomized frequency
- `isDescending` must be set to the direction
- Answer buttons must remain disabled
- Playback mode selector must be disabled

**FR-3.8**: After playback completes:
- `isPlaying` signal must be `false`
- Answer buttons must become enabled
- Playback mode selector must become enabled
- "Play Random Interval" button must remain disabled until an answer is selected

---

### FR-4: Replay Functionality

**FR-4.1**: Replay button must:
- Not be visible initially (before any interval is played)
- Become visible after the first interval is played
- Be enabled when visible and not playing
- Be disabled during playback
- Show "Playing..." text during playback
- Show "Replay" text when not playing

**FR-4.2**: Replay must:
- Play the same interval that was last played
- Use the same base frequency
- Use the same direction (ascending/descending)
- Use the current playback mode
- Not change the `correctAnswer`

**FR-4.3**: Replay must work:
- After initial playback
- After answer selection
- Multiple times in succession

---

### FR-5: Answer Selection and Feedback

**FR-5.1**: Answer buttons must:
- Be disabled initially (before interval is played)
- Be enabled after playback completes
- Be disabled during playback
- Be disabled after an answer is selected
- Display only intervals that are selected in the sidebar (see FR-8)

**FR-5.2**: Answer selection must:
- Only be allowed after playback completes
- Only be allowed if `correctAnswer` is set
- Not be allowed if `showResult` is already true
- Store the selected interval as `selectedAnswer`
- Set `showResult` to `true`

**FR-5.3**: Result feedback must:
- Display a result message after answer selection
- Show "✓ Correct! It was [interval name]" if answer is correct
- Show "✗ Incorrect. The answer was [interval name]" if answer is incorrect
- Highlight the correct answer button with `correct` class
- Highlight the wrong answer button (if selected incorrectly) with `wrong` class

**FR-5.4**: Score must update immediately after answer selection.

**FR-5.5**: After answer selection:
- "Play Random Interval" button must become enabled
- Answer buttons must remain disabled
- Result message must remain visible

---

### FR-6: Playback Modes

**FR-6.1**: The application must support three playback modes:
- **Sequential Only**: Play the two notes separately (one after the other)
- **Harmony Only**: Play both notes together simultaneously
- **Sequential + Harmony**: Play sequential notes first, then harmony (default)

**FR-6.2**: Playback mode selector must:
- Display three radio button options
- Have "Sequential + Harmony" selected by default
- Be disabled during playback
- Be enabled when not playing
- Persist selection across multiple intervals

**FR-6.3**: Each playback mode must:
- Use the selected mode for all interval playback
- Apply to both "Play Random Interval" and "Replay" actions
- Use the same timing parameters (800ms note duration, 200ms gap)

---

### FR-7: Visualization Controls

**FR-7.1**: Pitch Visualization toggle must:
- Be visible as a toggle button
- Show "✓ Pitch Visualization" when active
- Show "○ Pitch Visualization" when inactive
- Be **active by default** so users see cues unless they opt out
- Toggle on/off when clicked
- Show/hide the pitch visualization accordingly

**FR-7.2**: Spectrum Visualization toggle must:
- Be visible as a toggle button
- Show "✓ Spectrum Visualization" when active
- Show "○ Spectrum Visualization" when inactive
- Be **active by default** so users see cues unless they opt out
- Toggle on/off when clicked
- Show/hide the spectrum visualization accordingly

**FR-7.3**: Visualizations must:
- Be independent (can be toggled separately)
- Both can be visible simultaneously
- Both can be hidden simultaneously
- Properly initialize when toggled on
- Properly cleanup when toggled off

---

### FR-8: Interval Selection Sidebar

**FR-8.1**: Sidebar must display a list of all available intervals:
- Major 2nd (2 semitones)
- Major 3rd (4 semitones)
- Perfect 4th (5 semitones)
- Perfect 5th (7 semitones)
- Major 6th (9 semitones)
- Major 7th (11 semitones)
- Octave (12 semitones)

**FR-8.2**: Interval selection must:
- Have all intervals selected by default
- Allow selecting/deselecting individual intervals via checkboxes
- Allow selecting/deselecting multiple intervals
- Persist selection during the session

**FR-8.3**: Answer buttons must:
- Display only intervals that are selected in the sidebar
- Update dynamically when intervals are selected/deselected
- Hide intervals that are deselected

**FR-8.4**: Random interval playback must:
- Only select from intervals that are currently selected
- Show alert if no intervals are selected
- Prevent playback if no intervals are selected

---

### FR-9: Pitch Visualization

**FR-9.1**: Pitch visualization must:
- Display only when `showPitchVisualization` is `true` and `currentInterval` is set
- Show two horizontal lines representing the two notes
- Show a connecting line between the two notes
- Use semitone-based spacing (not frequency-based)

**FR-9.2**: Visual elements must:
- Higher note always displayed at the top
- Lower note always displayed at the bottom
- Visual distance proportional to semitone distance
- Active notes highlighted during playback
- First note displayed in green color
- Second note displayed in blue color
- Connection line displayed with gradient (green to blue)

**FR-9.3**: Active state must:
- Highlight the first note when it's playing
- Highlight the second note when it's playing
- Highlight both notes during harmony playback
- Update in real-time during playback

---

### FR-10: Spectrum Visualization

**FR-10.1**: Spectrum visualization must:
- Display only when `showSpectrumVisualization` is `true`
- Show real-time frequency spectrum analysis
- Use logarithmic frequency scale
- Display frequency range based on possible playback frequencies

**FR-10.2**: Frequency range calculation must:
- Minimum: lowest possible base frequency (-4 semitones from A4) with descending interval (-12 semitones)
- Maximum: highest possible base frequency (+4 semitones from A4) with ascending interval (+12 semitones)
- Use 60% of canvas height for visualization
- Center the visualization vertically

**FR-10.3**: Visualization must:
- Update in real-time during playback
- Show frequency bars with gradient colors
- Use dark background
- Display bars with rounded corners
- Show glow effects for active bars

---

## Technical Requirements

### TR-1: Audio Generation

**TR-1.1**: Audio must be generated using Web Audio API.

**TR-1.2**: Tones must be pure fundamental frequencies:
- Use low-pass filter with cutoff at 1.1x fundamental frequency
- Use Butterworth filter response (Q = 0.707)
- Maximum gain of 0.8 to prevent clipping

**TR-1.3**: Audio context must:
- Be properly initialized
- Resume on user interaction (browser requirement)
- Handle audio context state properly

---

### TR-2: State Management

**TR-2.1**: Component must use Angular signals for reactive state:
- `isPlaying`: Boolean indicating if audio is currently playing
- `activeNote`: Current active note (1, 2, 'both', or null)
- `currentInterval`: Currently played interval
- `currentBaseFrequency`: Base frequency of current interval
- `correctAnswer`: Correct answer for current quiz
- `selectedAnswer`: User's selected answer
- `showResult`: Boolean indicating if result should be shown
- `score`: Object with `correct` and `total` properties
- `firstNoteFrequency`, `secondNoteFrequency`: Actual playback frequencies
- `firstNoteSemitones`, `secondNoteSemitones`: Semitone positions for visualization
- `isDescending`: Boolean indicating interval direction
- `showPitchVisualization`, `showSpectrumVisualization`: Visualization visibility
- `playbackMode`: Current playback mode ('sequential', 'harmony', 'both')
- `selectedIntervals`: Set of selected interval names

**TR-2.2**: Computed signals must:
- `availableIntervals`: Filter intervals based on selection

---

### TR-3: Component Lifecycle

**TR-3.1**: `ngAfterViewInit` must:
- Initialize spectrum visualization if enabled
- Set up effect watchers for visualization toggles

**TR-3.2**: `ngOnDestroy` must:
- Clean up spectrum visualization
- Stop any running animations
- Remove event listeners

---

### TR-4: Visualization Services

**TR-4.1**: Must use `PitchVisualization` service for:
- Calculating pitch positions
- Calculating interval line height
- Calculating interval line bottom position

**TR-4.2**: Must use `SpectrumVisualization` service for:
- Setting up spectrum canvas
- Drawing frequency spectrum
- Handling canvas resizing
- Cleaning up animations

---

## UI/UX Requirements

### UX-1: Button States

**UX-1.1**: Buttons must have clear disabled/enabled states:
- Disabled buttons must be visually distinct
- Disabled buttons must not be clickable
- Button text must update to reflect state (e.g., "Playing...")

**UX-1.2**: Button interactions must:
- Provide visual feedback on hover
- Be clearly labeled and accessible
- Have appropriate tooltips where needed

---

### UX-2: Visual Feedback

**UX-2.1**: Result messages must:
- Be clearly visible
- Use distinct colors for correct/incorrect
- Display appropriate icons (✓ for correct, ✗ for incorrect)
- Show the correct answer name

**UX-2.2**: Answer buttons must:
- Show visual feedback when correct (highlighted)
- Show visual feedback when wrong (highlighted differently)
- Be clearly distinguishable from each other

---

### UX-3: Responsive Design

**UX-3.1**: Layout must:
- Work on desktop viewports
- Work on tablet viewports
- Work on mobile viewports
- Maintain functionality across screen sizes

---

## Accessibility Requirements

### A11Y-1: Keyboard Navigation

**A11Y-1.1**: All interactive elements must be keyboard accessible.

**A11Y-1.2**: Focus indicators must be visible.

**A11Y-1.3**: Tab order must be logical.

---

### A11Y-2: Screen Readers

**A11Y-2.1**: Buttons must have appropriate labels.

**A11Y-2.2**: Result messages must be announced.

**A11Y-2.3**: Score updates must be accessible.

---

### A11Y-3: Color Contrast

**A11Y-3.1**: All text must meet WCAG AA contrast requirements (4.5:1 for normal text, 3:1 for large text).

**A11Y-3.2**: Interactive elements must have sufficient contrast.

---

## Performance Requirements

### PERF-1: Audio Performance

**PERF-1.1**: Audio playback must start within 100ms of button click.

**PERF-1.2**: No audio artifacts or clipping.

**PERF-1.3**: Smooth transitions between notes.

---

### PERF-2: Visualization Performance

**PERF-2.1**: Visualizations must update at 60fps during playback.

**PERF-2.2**: No memory leaks when toggling visualizations.

**PERF-2.3**: Canvas must resize properly on window resize.

---

## Data Requirements

### DATA-1: Interval Data

**DATA-1.1**: Supported intervals:
- Major 2nd: 2 semitones
- Major 3rd: 4 semitones
- Perfect 4th: 5 semitones
- Perfect 5th: 7 semitones
- Major 6th: 9 semitones
- Major 7th: 11 semitones
- Octave: 12 semitones

**DATA-1.2**: Intervals must be defined in `STANDARD_INTERVALS` constant.

---

### DATA-2: Frequency Calculations

**DATA-2.1**: Base frequency: A4 = 440 Hz.

**DATA-2.2**: Frequency calculation must use: `frequency = baseFrequency * 2^(semitones/12)`.

**DATA-2.3**: Base frequency randomization: ±4 semitones from A4.

**DATA-2.4**: Maximum display range: 12 semitones (1 octave).

---

## Error Handling Requirements

### ERR-1: User Input Validation

**ERR-1.1**: Must prevent playback if no intervals are selected (show alert).

**ERR-1.2**: Must prevent answer selection before interval is played.

**ERR-1.3**: Must prevent replay if no interval has been played.

---

### ERR-2: Audio Context Errors

**ERR-2.1**: Must handle audio context suspension gracefully.

**ERR-2.2**: Must resume audio context on user interaction.

**ERR-2.3**: Must handle browser audio restrictions.

---

## Browser Compatibility

### COMPAT-1: Supported Browsers

**COMPAT-1.1**: Must work in:
- Chrome/Edge (Chromium)
- Firefox
- Safari

**COMPAT-1.2**: Must use Web Audio API (supported in all modern browsers).

---

## Testing Requirements

### TEST-1: E2E Tests

**TEST-1.1**: Must have e2e tests for:
- Page load and initial state
- Playing random intervals
- Answer selection and feedback
- Score tracking
- Replay functionality
- Visualization toggles
- Playback mode selection
- Interval selection

**TEST-1.2**: Tests must use Playwright framework.

**TEST-1.3**: Audio must be mocked in tests.

---

## Design System Requirements

### DS-1: Colors

**DS-1.1**: Must use WCAG AA compliant color system:
- Primary: #5B6BC6 to #6B4C93 (purple gradient)
- Secondary: #2E7D32 to #1B5E20 (green)
- Tertiary: #E65100 to #BF360C (orange)
- Quaternary: #1565C0 to #0D47A1 (blue)

**DS-1.2**: Text colors must meet contrast requirements.

---

### DS-2: Spacing and Layout

**DS-2.1**: Must use consistent spacing scale.

**DS-2.2**: Must use consistent border radius values.

**DS-2.3**: Must use unified shadow system.

---

## Implementation Notes

### Notes on Current Implementation

1. **Audio Service**: Uses `playIntervalWithMode()` method which dispatches to specialized methods (`playIntervalSequential`, `playIntervalHarmony`, `playIntervalBoth`).

2. **Visualization Services**: Uses shared services (`PitchVisualization`, `SpectrumVisualization`) to avoid code duplication.

3. **State Management**: Uses Angular signals for reactive state management.

4. **Pure Tones**: All audio generation uses low-pass filters to ensure pure fundamental frequencies.

5. **Semitone-based Visualization**: Pitch visualization uses semitone distance, not frequency, for consistent visual spacing.

6. **Randomization**: Base frequency and interval direction are both randomized for variety.

7. **Answer Button Logic**: Buttons are disabled when `!showResult() && !correctAnswer()`, meaning they're disabled initially and after selection, but enabled after playback completes.

---

## Change History

- **v2.3.1**: Added base frequency selector (interval visualizer only)
- **v2.3.0**: UI revamp with WCAG AA compliant colors
- **v2.2.0**: Refactored interval playback methods
- **v2.1.0**: Extended keyboard range
- **v2.0.0**: Added keyboard page
- **v1.8.0**: Pure fundamental tone generation
- **v1.7.0**: Added pitch matcher page
- **v1.6.0**: Added reset score button
- **v1.5.0**: Added navigation menu and playback mode selector
- **v1.4.0**: Added playback mode selector to interval visualizer
- **v1.3.0**: Enhanced interval visualizer with multiple visualizations
- **v1.2.0**: Added spectrum visualization and interval selection sidebar
- **v1.1.0**: Added harmony playback
- **v1.0.0**: Initial release with basic interval trainer functionality


