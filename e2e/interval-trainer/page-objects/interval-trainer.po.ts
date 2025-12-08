import { Page, Locator } from '@playwright/test';

/**
 * Page Object Model for Interval Trainer page
 */
export class IntervalTrainerPage {
  readonly page: Page;

  // Page elements
  readonly heading: Locator;
  readonly scoreDisplay: Locator;
  readonly scoreValue: Locator;
  readonly resetScoreButton: Locator;
  readonly playRandomIntervalButton: Locator;
  readonly replayButton: Locator;
  readonly pitchVisualizationToggle: Locator;
  readonly spectrumVisualizationToggle: Locator;
  readonly playbackModeSequential: Locator;
  readonly playbackModeHarmony: Locator;
  readonly playbackModeBoth: Locator;
  readonly resultMessage: Locator;
  readonly resultCorrect: Locator;
  readonly resultIncorrect: Locator;
  readonly intervalButtons: Locator;
  readonly intervalSelectionSidebar: Locator;
  readonly intervalCheckboxes: Locator;

  constructor(page: Page) {
    this.page = page;

    // Main elements
    this.heading = page.getByRole('heading', { name: 'Interval Trainer' });
    this.scoreDisplay = page.locator('.score-display');
    this.scoreValue = page.locator('.score-value');
    this.resetScoreButton = page.locator('.reset-score-button');
    this.playRandomIntervalButton = page.locator('.play-button');
    this.replayButton = page.locator('.replay-button');

    // Visualization toggles
    this.pitchVisualizationToggle = page.locator('.toggle-button').filter({ hasText: /Pitch Visualization/i });
    this.spectrumVisualizationToggle = page.locator('.toggle-button').filter({ hasText: /Spectrum Visualization/i });

    // Playback mode selectors
    this.playbackModeSequential = page.getByLabel('Sequential Only');
    this.playbackModeHarmony = page.getByLabel('Harmony Only');
    this.playbackModeBoth = page.getByLabel('Sequential + Harmony');

    // Result messages
    this.resultMessage = page.locator('.result-message');
    this.resultCorrect = page.locator('.result-correct');
    this.resultIncorrect = page.locator('.result-incorrect');

    // Interval answer buttons
    this.intervalButtons = page.locator('.interval-button');

    // Interval selection sidebar
    this.intervalSelectionSidebar = page.locator('.interval-selection-sidebar');
    this.intervalCheckboxes = page.locator('.interval-checkbox input[type="checkbox"]');
  }

  /**
   * Navigate to the interval trainer page
   */
  async goto(): Promise<void> {
    await this.page.goto('/interval-trainer');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the current score as an object
   */
  async getScore(): Promise<{ correct: number; total: number }> {
    const scoreText = await this.scoreValue.textContent();
    if (!scoreText) {
      return { correct: 0, total: 0 };
    }
    const [correct, total] = scoreText.split(' / ').map(Number);
    return { correct, total };
  }

  /**
   * Click the "Play Random Interval" button
   */
  async playRandomInterval(): Promise<void> {
    await this.playRandomIntervalButton.click();
  }

  /**
   * Click the "Replay" button
   */
  async replayInterval(): Promise<void> {
    await this.replayButton.click();
  }

  /**
   * Select an interval answer by name
   */
  async selectAnswer(intervalName: string): Promise<void> {
    await this.intervalButtons.filter({ hasText: intervalName }).first().click();
  }

  /**
   * Get all available interval button names
   */
  async getAvailableIntervals(): Promise<string[]> {
    const buttons = await this.intervalButtons.all();
    const names = await Promise.all(buttons.map(btn => btn.textContent()));
    return names.filter((name): name is string => name !== null);
  }

  /**
   * Wait for playback to complete
   * Playback duration: ~2.6s for "both" mode (sequential + harmony)
   */
  async waitForPlaybackComplete(): Promise<void> {
    // Wait for button to be enabled (playback finished)
    // Maximum playback time is ~3s, so wait up to 5s to be safe
    await this.playRandomIntervalButton.waitFor({ 
      state: 'attached',
      timeout: 5000 
    });
    
    // Wait for button to not be disabled
    let attempts = 0;
    const maxAttempts = 50; // 5 seconds total (50 * 100ms)
    while (attempts < maxAttempts) {
      const isDisabled = await this.playRandomIntervalButton.isDisabled();
      if (!isDisabled) {
        break;
      }
      await this.page.waitForTimeout(100);
      attempts++;
    }
    
    // Wait a bit more for state to settle
    await this.page.waitForTimeout(300);
  }

  /**
   * Check if result message is visible
   */
  async isResultVisible(): Promise<boolean> {
    return await this.resultMessage.isVisible();
  }

  /**
   * Get result message text
   */
  async getResultText(): Promise<string | null> {
    if (await this.resultCorrect.isVisible()) {
      return await this.resultCorrect.textContent();
    }
    if (await this.resultIncorrect.isVisible()) {
      return await this.resultIncorrect.textContent();
    }
    return null;
  }

  /**
   * Toggle pitch visualization
   */
  async togglePitchVisualization(): Promise<void> {
    await this.pitchVisualizationToggle.click();
  }

  /**
   * Toggle spectrum visualization
   */
  async toggleSpectrumVisualization(): Promise<void> {
    await this.spectrumVisualizationToggle.click();
  }

  /**
   * Select playback mode
   */
  async selectPlaybackMode(mode: 'sequential' | 'harmony' | 'both'): Promise<void> {
    switch (mode) {
      case 'sequential':
        await this.playbackModeSequential.click();
        break;
      case 'harmony':
        await this.playbackModeHarmony.click();
        break;
      case 'both':
        await this.playbackModeBoth.click();
        break;
    }
  }

  /**
   * Toggle interval selection in sidebar
   */
  async toggleIntervalSelection(intervalName: string): Promise<void> {
    const checkbox = this.page.locator(`.interval-checkbox:has-text("${intervalName}") input[type="checkbox"]`);
    await checkbox.click();
  }

  /**
   * Check if interval is selected in sidebar
   */
  async isIntervalSelected(intervalName: string): Promise<boolean> {
    const checkbox = this.page.locator(`.interval-checkbox:has-text("${intervalName}") input[type="checkbox"]`);
    return await checkbox.isChecked();
  }

  /**
   * Reset score
   */
  async resetScore(): Promise<void> {
    await this.resetScoreButton.click();
  }
}

