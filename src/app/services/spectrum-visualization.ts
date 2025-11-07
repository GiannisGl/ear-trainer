import { Injectable } from '@angular/core';
import { Audio } from './audio';

export interface SpectrumVisualizationConfig {
  minFrequency: number;
  maxFrequency: number;
  visualizationHeightPercent?: number; // Default 0.6 (60%)
}

/**
 * Service for spectrum visualization on canvas
 */
@Injectable({
  providedIn: 'root',
})
export class SpectrumVisualization {
  constructor(private audioService: Audio) {}

  /**
   * Setup and start spectrum visualization on a canvas
   * @param canvas The canvas element to draw on
   * @param config Configuration for frequency range and visualization
   * @returns Cleanup function to stop the animation
   */
  setup(
    canvas: HTMLCanvasElement,
    config: SpectrumVisualizationConfig
  ): () => void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Could not get 2d context');
      return () => {};
    }

    const visualizationHeightPercent = config.visualizationHeightPercent ?? 0.6;
    let animationFrameId: number | null = null;
    let analyser: AnalyserNode | null = null;
    let canvasWidth = 0;
    let canvasHeight = 0;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        setTimeout(resizeCanvas, 100);
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      canvasWidth = rect.width;
      canvasHeight = rect.height;
      
      canvas.width = canvasWidth * dpr;
      canvas.height = canvasHeight * dpr;
      
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    const resizeHandler = resizeCanvas;
    window.addEventListener('resize', resizeHandler);

    this.audioService.resume().then(() => {
      analyser = this.audioService.getAnalyser();
      if (!analyser) {
        console.warn('Analyser not available');
        return;
      }

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const sampleRate = this.audioService.getSampleRate();
      const frequencyResolution = sampleRate / (analyser.fftSize || 2048);
      
      const frequencyToBin = (freq: number): number => {
        return Math.floor(freq / frequencyResolution);
      };
      
      const logMin = Math.log2(config.minFrequency);
      const logMax = Math.log2(config.maxFrequency);
      const logRange = logMax - logMin;

      const draw = () => {
        if (!analyser || !ctx) return;

        animationFrameId = requestAnimationFrame(draw);

        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && (rect.width !== canvasWidth || rect.height !== canvasHeight)) {
          resizeCanvas();
        }

        if (canvasWidth === 0 || canvasHeight === 0) {
          return;
        }

        analyser.getByteFrequencyData(dataArray);

        // Clear canvas
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Calculate visualization area
        const vizHeight = canvasHeight * visualizationHeightPercent;
        const vizTop = (canvasHeight - vizHeight) / 2;
        const vizBottom = vizTop + vizHeight;

        // Draw frequency bars using logarithmic scale
        const barCount = 256;
        const barWidth = canvasWidth / barCount;
        let x = 0;

        for (let i = 0; i < barCount; i++) {
          const logPosition = logMin + (i / barCount) * logRange;
          const frequency = Math.pow(2, logPosition);
          
          const binIndex = Math.min(bufferLength - 1, Math.max(0, frequencyToBin(frequency)));
          const value = dataArray[binIndex] || 0;
          
          const barHeight = (value / 255) * vizHeight;

          if (barHeight > 1) {
            const barTop = vizBottom - barHeight;
            const gradient = ctx.createLinearGradient(0, barTop, 0, vizBottom);
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, barTop, barWidth - 1, barHeight);
          }

          x += barWidth;
        }
      };

      draw();
    });

    // Return cleanup function
    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      window.removeEventListener('resize', resizeHandler);
    };
  }
}

