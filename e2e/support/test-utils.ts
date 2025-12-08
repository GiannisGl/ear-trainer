import { Page } from '@playwright/test';

/**
 * Utility functions for e2e tests
 */

/**
 * Wait for Angular to be ready
 */
export async function waitForAngular(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  // Wait a bit more for Angular to finish rendering
  await page.waitForTimeout(500);
}

/**
 * Mock AudioContext to avoid actual audio playback in tests
 */
export async function mockAudioContext(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // Mock AudioContext
    (window as any).AudioContext = class MockAudioContext {
      state = 'running';
      destination: any;
      currentTime = 0;

      constructor() {
        this.destination = {
          connect: () => {},
        };
      }

      createOscillator() {
        return {
          frequency: {
            value: 440,
            setValueAtTime: () => {},
          },
          type: 'sine',
          connect: () => {},
          start: () => {},
          stop: () => {},
        };
      }

      createGain() {
        return {
          gain: {
            value: 0.8,
            setValueAtTime: () => {},
            linearRampToValueAtTime: () => {},
            cancelScheduledValues: () => {},
          },
          connect: () => {},
        };
      }

      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: {
            value: 440,
            setValueAtTime: () => {},
          },
          Q: {
            value: 0.707,
            setValueAtTime: () => {},
          },
          connect: () => {},
        };
      }

      createAnalyser() {
        return {
          fftSize: 2048,
          frequencyBinCount: 1024,
          getByteTimeDomainData: () => {},
          getByteFrequencyData: () => {},
        };
      }

      resume() {
        return Promise.resolve();
      }
    };

    // Mock getUserMedia for microphone access
    (navigator as any).mediaDevices = {
      getUserMedia: () => Promise.resolve({} as MediaStream),
    };
  });
}


