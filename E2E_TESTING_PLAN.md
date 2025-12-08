# E2E Testing Plan for Interval Trainer Page

## Testing Framework Recommendation

### Primary Choice: **Playwright**
- **Why Playwright?**
  - Modern, fast, and reliable
  - Excellent browser automation (Chromium, Firefox, WebKit)
  - Built-in auto-waiting and retry mechanisms
  - Great debugging tools (trace viewer, screenshots, videos)
  - Strong TypeScript support
  - Can test audio playback and Web Audio API interactions
  - Good for CI/CD integration
  - Active community and regular updates

### Alternative: **Cypress**
- Good option if team prefers different approach
- Excellent developer experience
- Time-travel debugging
- Real browser testing

### Why Not Protractor?
- Protractor is deprecated (as of 2023)
- Angular team recommends Playwright or Cypress

---

## Test Structure

```
e2e/
├── interval-trainer/
│   ├── interval-trainer.spec.ts
│   ├── page-objects/
│   │   └── interval-trainer.po.ts
│   └── fixtures/
│       └── test-data.ts
└── support/
    ├── audio-helpers.ts
    └── test-utils.ts
```

---

## Use Cases to Test

### 1. **Page Load and Initial State**
**Priority: High**

**Test Cases:**
- [ ] Page loads successfully at `/interval-trainer` route
- [ ] Page title "Interval Trainer" is displayed
- [ ] Score displays as "0 / 0" initially
- [ ] "Reset Score" button is disabled initially (score.total === 0)
- [ ] "Play Random Interval" button is enabled
- [ ] "Replay" button is disabled initially (no interval played yet)
- [ ] All interval answer buttons are present and enabled
- [ ] Pitch visualization toggle is active by default
- [ ] Spectrum visualization toggle is active by default
- [ ] Playback mode "Sequential + Harmony" is selected by default
- [ ] All intervals are selected by default in the sidebar

**Assertions:**
- DOM elements are visible
- Initial state signals match expected values
- No console errors

---

### 2. **Playing Random Intervals**
**Priority: High**

**Test Cases:**
- [ ] Clicking "Play Random Interval" button triggers playback
- [ ] Button becomes disabled during playback
- [ ] Button re-enables after playback completes
- [ ] Random interval is selected from available intervals
- [ ] Base frequency is randomized within ±4 semitones from A4
- [ ] Interval can be ascending or descending (random)
- [ ] Current interval is stored correctly
- [ ] Answer buttons remain enabled during playback
- [ ] Visualizations update during playback (if visible)

**Assertions:**
- `isPlaying` signal becomes true, then false
- `currentInterval` signal is set
- `currentBaseFrequency` signal is set
- Audio context is active
- Button states change correctly

---

### 3. **Answer Selection and Feedback**
**Priority: High**

**Test Cases:**
- [ ] User can select an answer after interval plays
- [ ] Selecting correct answer shows success message
- [ ] Selecting incorrect answer shows failure message
- [ ] Correct answer is highlighted/displayed
- [ ] Score increments correctly (correct/total)
- [ ] Score persists during session
- [ ] Result message displays appropriate text
- [ ] Answer buttons are disabled after selection
- [ ] "Play Random Interval" button re-enables after answer selection

**Assertions:**
- Score increases correctly
- Result message matches selection
- UI feedback is visible
- Signals update correctly

---

### 4. **Replay Functionality**
**Priority: Medium**

**Test Cases:**
- [ ] "Replay" button is enabled after first interval plays
- [ ] Clicking "Replay" plays the same interval again
- [ ] Replay uses same base frequency and interval
- [ ] Replay uses same direction (ascending/descending)
- [ ] Replay button is disabled during playback
- [ ] Replay works after answer selection
- [ ] Multiple replays work correctly

**Assertions:**
- Same interval and frequency are played
- Button states update correctly
- Audio playback occurs

---

### 5. **Score Reset**
**Priority: Medium**

**Test Cases:**
- [ ] "Reset Score" button is disabled when score is 0/0
- [ ] "Reset Score" button is enabled after at least one answer
- [ ] Clicking "Reset Score" resets to 0/0
- [ ] Button becomes disabled again after reset
- [ ] Reset works at any point during session

**Assertions:**
- Score resets to { correct: 0, total: 0 }
- Button state updates correctly

---

### 6. **Visualization Toggles**
**Priority: Medium**

**Test Cases:**
- [ ] Toggle "Pitch Visualization" on/off
- [ ] Toggle "Spectrum Visualization" on/off
- [ ] Both visualizations can be toggled independently
- [ ] Visualizations hide/show correctly
- [ ] Canvas elements are created/destroyed properly
- [ ] No memory leaks when toggling
- [ ] Visualizations update when toggled during playback

**Assertions:**
- Canvas elements appear/disappear
- Cleanup functions are called
- No console errors

---

### 7. **Playback Mode Selection**
**Priority: Medium**

**Test Cases:**
- [ ] Can select "Sequential Only" mode
- [ ] Can select "Harmony Only" mode
- [ ] Can select "Sequential + Harmony" mode
- [ ] Playback mode is disabled during playback
- [ ] Selected mode persists across intervals
- [ ] Each mode plays intervals correctly
- [ ] Mode selection affects playback behavior

**Assertions:**
- Radio buttons update correctly
- Playback behavior matches selected mode
- Signals update correctly

---

### 8. **Interval Selection (Sidebar)**
**Priority: Medium**

**Test Cases:**
- [ ] All intervals are selected by default
- [ ] Can deselect individual intervals
- [ ] Can select/deselect multiple intervals
- [ ] Answer buttons update to show only selected intervals
- [ ] "Play Random Interval" only uses selected intervals
- [ ] Selecting no intervals disables "Play Random Interval"
- [ ] Interval selection persists during session

**Assertions:**
- Checkbox states update
- Answer buttons filter correctly
- Available intervals computed correctly

---

### 9. **Visualization Rendering**
**Priority: Low**

**Test Cases:**
- [ ] Pitch visualization displays when enabled
- [ ] Spectrum visualization displays when enabled
- [ ] Visualizations show correct note positions
- [ ] Interval line connects two notes correctly
- [ ] Active notes are highlighted during playback
- [ ] Visualizations update in real-time

**Assertions:**
- Canvas elements are rendered
- Visual elements appear correctly
- No rendering errors

---

### 10. **Edge Cases and Error Handling**
**Priority: Medium**

**Test Cases:**
- [ ] Rapid clicking "Play Random Interval" doesn't break state
- [ ] Selecting answer before interval finishes (if possible)
- [ ] Browser audio context restrictions (user interaction required)
- [ ] All intervals deselected edge case
- [ ] Very long session (memory leaks)
- [ ] Page refresh maintains no state (expected behavior)

**Assertions:**
- No crashes or errors
- State remains consistent
- Graceful error handling

---

### 11. **Accessibility**
**Priority: Medium**

**Test Cases:**
- [ ] All buttons are keyboard accessible
- [ ] Focus indicators are visible
- [ ] Screen reader compatibility (if applicable)
- [ ] ARIA labels are present
- [ ] Color contrast meets WCAG AA
- [ ] Disabled buttons are properly announced

**Assertions:**
- Keyboard navigation works
- Focus states are visible
- Accessibility attributes present

---

### 12. **Responsive Design**
**Priority: Low**

**Test Cases:**
- [ ] Page layout works on mobile viewport
- [ ] Page layout works on tablet viewport
- [ ] Page layout works on desktop viewport
- [ ] Visualizations scale correctly
- [ ] Buttons remain accessible
- [ ] Sidebar adapts to screen size

**Assertions:**
- Layout doesn't break
- Elements remain visible and accessible

---

## Test Implementation Strategy

### Phase 1: Core Functionality (High Priority)
1. Page load and initial state
2. Playing random intervals
3. Answer selection and feedback
4. Score tracking

### Phase 2: User Interactions (Medium Priority)
5. Replay functionality
6. Score reset
7. Visualization toggles
8. Playback mode selection
9. Interval selection

### Phase 3: Polish and Edge Cases (Low/Medium Priority)
10. Visualization rendering
11. Edge cases and error handling
12. Accessibility
13. Responsive design

---

## Mocking Strategy

### Audio Context Mocking
- Mock `AudioContext` and `OscillatorNode` for faster tests
- Use `sinon` or similar for stubbing audio methods
- Verify audio methods are called with correct parameters
- Test audio timing without actual playback

### Example Mock Structure:
```typescript
// Mock AudioContext
const mockAudioContext = {
  createOscillator: () => ({
    frequency: { setValueAtTime: jest.fn() },
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  }),
  createGain: () => ({
    gain: { setValueAtTime: jest.fn() },
    connect: jest.fn(),
  }),
  // ... other methods
};
```

---

## Test Data

### Intervals to Test
- Major 2nd (2 semitones)
- Major 3rd (4 semitones)
- Perfect 4th (5 semitones)
- Perfect 5th (7 semitones)
- Major 6th (9 semitones)
- Major 7th (11 semitones)
- Octave (12 semitones)

### Test Scenarios
- Correct answer selection
- Incorrect answer selection
- All intervals selected
- Single interval selected
- No intervals selected (edge case)

---

## Performance Considerations

- Tests should complete in reasonable time (< 30 seconds per test suite)
- Use `page.waitForTimeout()` sparingly, prefer `waitForSelector()` or `waitForLoadState()`
- Mock audio to avoid actual playback delays
- Run tests in headless mode for CI/CD

---

## CI/CD Integration

- Run e2e tests on pull requests
- Run full suite on main branch
- Generate test reports and screenshots on failure
- Use Playwright's trace viewer for debugging failures

---

## Success Criteria

- ✅ All high-priority tests pass
- ✅ Core user flows work end-to-end
- ✅ No regressions introduced
- ✅ Tests run reliably in CI/CD
- ✅ Test coverage > 80% of critical paths

---

## Next Steps

1. Install Playwright: `npm install -D @playwright/test`
2. Initialize Playwright: `npx playwright install`
3. Create test structure and page objects
4. Implement Phase 1 tests
5. Set up CI/CD integration
6. Expand to Phase 2 and Phase 3


