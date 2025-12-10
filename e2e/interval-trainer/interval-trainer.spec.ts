import { test, expect } from '@playwright/test';
import { IntervalTrainerPage } from './page-objects/interval-trainer.po';
import { waitForAngular, mockAudioContext } from '../support/test-utils';

test.describe('Interval Trainer - Phase 1: Core Functionality', () => {
  let page: IntervalTrainerPage;

  test.beforeEach(async ({ page: playwrightPage }) => {
    // Mock audio context to avoid actual playback
    await mockAudioContext(playwrightPage);
    
    page = new IntervalTrainerPage(playwrightPage);
    await page.goto();
    await waitForAngular(playwrightPage);
  });

  test.describe('1. Page Load and Initial State', () => {
    test('should load the page successfully', async () => {
      await expect(page.heading).toBeVisible();
      await expect(page.heading).toHaveText('Interval Trainer');
    });

    test('should display initial score as 0 / 0', async () => {
      const score = await page.getScore();
      expect(score).toEqual({ correct: 0, total: 0 });
      await expect(page.scoreValue).toHaveText('0 / 0');
    });

    test('should have Reset Score button disabled initially', async () => {
      await expect(page.resetScoreButton).toBeDisabled();
    });

    test('should have Play Random Interval button enabled initially', async () => {
      await expect(page.playRandomIntervalButton).toBeEnabled();
      await expect(page.playRandomIntervalButton).toHaveText('Play Random Interval');
    });

    test('should not show Replay button initially', async () => {
      await expect(page.replayButton).not.toBeVisible();
    });

    test('should have all interval answer buttons present', async () => {
      const intervals = await page.getAvailableIntervals();
      expect(intervals.length).toBeGreaterThan(0);
      
      // All interval buttons should be present (but disabled initially until interval is played)
      const buttons = page.intervalButtons;
      const count = await buttons.count();
      expect(count).toBeGreaterThan(0);
      
      // Buttons are disabled initially (no correctAnswer set yet)
      for (let i = 0; i < count; i++) {
        await expect(buttons.nth(i)).toBeDisabled();
      }
    });

    test('should have pitch visualization toggle inactive by default', async () => {
      const classes = await page.pitchVisualizationToggle.getAttribute('class');
      expect(classes).not.toContain('active');
    });

    test('should have spectrum visualization toggle inactive by default', async () => {
      const classes = await page.spectrumVisualizationToggle.getAttribute('class');
      expect(classes).not.toContain('active');
    });

    test('should have Sequential + Harmony playback mode selected by default', async () => {
      await expect(page.playbackModeBoth).toBeChecked();
      await expect(page.playbackModeSequential).not.toBeChecked();
      await expect(page.playbackModeHarmony).not.toBeChecked();
    });

    test('should have all intervals selected by default in sidebar', async () => {
      const checkboxes = page.intervalCheckboxes;
      const count = await checkboxes.count();
      
      for (let i = 0; i < count; i++) {
        await expect(checkboxes.nth(i)).toBeChecked();
      }
    });

    test('should not show result message initially', async () => {
      await expect(page.resultMessage).not.toBeVisible();
    });
  });

  test.describe('2. Playing Random Intervals', () => {
    test('should play random interval when button is clicked', async () => {
      await page.playRandomInterval();
      
      // Button should show "Playing..." and be disabled during playback
      await expect(page.playRandomIntervalButton).toBeDisabled();
      await expect(page.playRandomIntervalButton).toHaveText('Playing...');
    });

    test('should re-enable button after playback completes', async () => {
      await page.playRandomInterval();
      
      // Wait for playback to complete
      await page.waitForPlaybackComplete();
      
      // Button should be enabled again
      await expect(page.playRandomIntervalButton).toBeEnabled();
      await expect(page.playRandomIntervalButton).toHaveText('Play Random Interval');
    });

    test('should show Replay button after interval is played', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      // Replay button should now be visible
      await expect(page.replayButton).toBeVisible();
      await expect(page.replayButton).toBeEnabled();
    });

    test('should keep answer buttons disabled during playback', async () => {
      await page.playRandomInterval();
      
      // Answer buttons should remain disabled while playing
      const buttons = page.intervalButtons;
      const count = await buttons.count();
      for (let i = 0; i < count; i++) {
        await expect(buttons.nth(i)).toBeDisabled();
      }
    });

    test('should enable answer buttons after playback completes', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      // Answer buttons should be enabled after playback
      const buttons = page.intervalButtons;
      const count = await buttons.count();
      for (let i = 0; i < count; i++) {
        await expect(buttons.nth(i)).toBeEnabled();
      }
    });

    test('should disable playback mode selector during playback', async () => {
      await page.playRandomInterval();
      
      // All playback mode options should be disabled
      await expect(page.playbackModeSequential).toBeDisabled();
      await expect(page.playbackModeHarmony).toBeDisabled();
      await expect(page.playbackModeBoth).toBeDisabled();
    });

    test('should enable playback mode selector after playback completes', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      // Playback mode options should be enabled again
      await expect(page.playbackModeSequential).toBeEnabled();
      await expect(page.playbackModeHarmony).toBeEnabled();
      await expect(page.playbackModeBoth).toBeEnabled();
    });
  });

  test.describe('3. Answer Selection and Feedback', () => {
    test('should allow selecting an answer after interval plays', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      // Get available intervals
      const intervals = await page.getAvailableIntervals();
      expect(intervals.length).toBeGreaterThan(0);
      
      // Select first available interval
      await page.selectAnswer(intervals[0]);
      
      // Result message should appear
      await expect(page.resultMessage).toBeVisible();
    });

    test('should show result message after answer selection', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      
      // Wait for result message to appear
      await expect(page.resultMessage).toBeVisible();

      // Should show either correct or incorrect message
      const resultText = await page.getResultText();
      expect(resultText).toBeTruthy();
      expect(resultText).toMatch(/Correct|Incorrect/);
    });

    test('should increment score after answer selection', async () => {
      const initialScore = await page.getScore();
      expect(initialScore.total).toBe(0);
      
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      
      // Wait for score to update
      await page.page.waitForTimeout(500);
      
      const newScore = await page.getScore();
      expect(newScore.total).toBe(1);
      // Correct count should be 0 or 1 depending on answer
      expect(newScore.correct).toBeGreaterThanOrEqual(0);
      expect(newScore.correct).toBeLessThanOrEqual(1);
    });

    test('should disable answer buttons after selection', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      
      // All answer buttons should be disabled after selection
      const buttons = page.intervalButtons;
      const count = await buttons.count();
      for (let i = 0; i < count; i++) {
        await expect(buttons.nth(i)).toBeDisabled();
      }
    });

    test('should re-enable Play Random Interval button after answer selection', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      
      // Play button should be enabled again
      await expect(page.playRandomIntervalButton).toBeEnabled();
    });

    test('should enable Reset Score button after at least one answer', async () => {
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      
      // Reset button should now be enabled
      await expect(page.resetScoreButton).toBeEnabled();
    });
  });

  test.describe('4. Score Tracking', () => {
    test('should track score correctly across multiple answers', async () => {
      // First answer
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      const intervals1 = await page.getAvailableIntervals();
      await page.selectAnswer(intervals1[0]);
      await page.page.waitForTimeout(500);
      
      const score1 = await page.getScore();
      expect(score1.total).toBe(1);
      
      // Second answer
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      const intervals2 = await page.getAvailableIntervals();
      await page.selectAnswer(intervals2[0]);
      await page.page.waitForTimeout(500);
      
      const score2 = await page.getScore();
      expect(score2.total).toBe(2);
      expect(score2.correct).toBeGreaterThanOrEqual(0);
      expect(score2.correct).toBeLessThanOrEqual(2);
    });

    test('should reset score correctly', async () => {
      // Answer a question first
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      await page.page.waitForTimeout(500);
      
      // Verify score is not zero
      const scoreBefore = await page.getScore();
      expect(scoreBefore.total).toBeGreaterThan(0);
      
      // Reset score
      await page.resetScore();
      await page.page.waitForTimeout(300);
      
      // Verify score is reset
      const scoreAfter = await page.getScore();
      expect(scoreAfter).toEqual({ correct: 0, total: 0 });
      await expect(page.scoreValue).toHaveText('0 / 0');
    });

    test('should disable Reset Score button after reset when score is 0', async () => {
      // Answer a question
      await page.playRandomInterval();
      await page.waitForPlaybackComplete();
      const intervals = await page.getAvailableIntervals();
      await page.selectAnswer(intervals[0]);
      await page.page.waitForTimeout(500);
      
      // Reset score
      await page.resetScore();
      await page.page.waitForTimeout(300);
      
      // Reset button should be disabled again
      await expect(page.resetScoreButton).toBeDisabled();
    });
  });
});

