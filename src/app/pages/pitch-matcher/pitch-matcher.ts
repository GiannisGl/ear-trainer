import { Component, signal, inject, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Audio } from '../../services/audio';

@Component({
  selector: 'app-pitch-matcher',
  imports: [CommonModule],
  templateUrl: './pitch-matcher.html',
  styleUrl: './pitch-matcher.scss',
})
export class PitchMatcher implements AfterViewInit, OnDestroy {
  private audioService = inject(Audio);
  
  private animationFrameId: number | null = null;
  private microphoneAnalyser: AnalyserNode | null = null;
  private microphoneStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;

  readonly isPlaying = signal(false);
  readonly isRecording = signal(false);
  readonly currentFrequency = signal<number | null>(null);
  readonly targetFrequency = signal<number | null>(null);
  readonly userFrequency = signal<number | null>(null);
  readonly targetSemitones = signal<number | null>(null);
  readonly userSemitones = signal<number | null>(null);

  private readonly baseFrequency = 440; // A4
  private readonly minSemitones = -12; // One octave below
  private readonly maxSemitones = 12; // One octave above

  ngAfterViewInit(): void {
    // Pitch detection will start when recording begins
  }

  ngOnDestroy(): void {
    this.stopMicrophone();
    this.stopPitchDetection();
  }

  private stopPitchDetection(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private startPitchDetection(): void {
    // Stop any existing detection loop
    this.stopPitchDetection();

    // Noise gate threshold - minimum amplitude to consider
    const noiseGateThreshold = 30; // Increased from 10 to filter more noise
    // Minimum frequency for human voice/hum (Hz) - filters out low-frequency noise
    const minVoiceFreq = 80;
    // Maximum frequency for voice/hum/whistle (Hz) - can be adjusted for higher whistles
    const maxVoiceFreq = 2000;

    const detectPitch = () => {
      // Only continue if still recording
      if (!this.isRecording() || !this.microphoneAnalyser || !this.audioContext) {
        this.animationFrameId = null;
        return;
      }

      try {
        const bufferLength = this.microphoneAnalyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        this.microphoneAnalyser.getByteFrequencyData(dataArray as any);

        const sampleRate = this.audioContext.sampleRate;
        const nyquist = sampleRate / 2;
        const frequencyResolution = nyquist / bufferLength;

        // Find the fundamental frequency (lowest strong peak in voice range)
        let bestPeak = { value: 0, index: -1, frequency: 0 };
        
        // Focus on human voice/hum/whistle frequency range
        const minIndex = Math.floor(minVoiceFreq / frequencyResolution);
        const maxIndex = Math.min(bufferLength - 1, Math.floor(maxVoiceFreq / frequencyResolution));

        // Look for the fundamental frequency (lowest strong peak)
        // This helps filter out harmonics and noise
        for (let i = minIndex; i <= maxIndex; i++) {
          const value = dataArray[i];
          
          // Check if this is a significant peak (above threshold)
          if (value > noiseGateThreshold) {
            const frequency = i * frequencyResolution;
            
            // Prefer lower frequencies (fundamental) over harmonics
            // But only if it's strong enough
            if (value > bestPeak.value || (value > noiseGateThreshold * 1.5 && frequency < bestPeak.frequency && bestPeak.frequency > 0)) {
              // Additional check: ensure it's not just noise by checking if it's significantly above neighbors
              const isPeak = this.isLocalPeak(dataArray, i, bufferLength);
              if (isPeak) {
                bestPeak = { value, index: i, frequency };
              }
            }
          }
        }

        // Only update if we found a valid peak in our training range
        if (bestPeak.value > noiseGateThreshold && bestPeak.frequency > 0) {
          const minFreq = this.baseFrequency * Math.pow(2, this.minSemitones / 12);
          const maxFreq = this.baseFrequency * Math.pow(2, this.maxSemitones / 12);
          
          if (bestPeak.frequency >= minFreq && bestPeak.frequency <= maxFreq) {
            this.userFrequency.set(bestPeak.frequency);
            // Calculate semitones from base frequency
            const semitones = 12 * Math.log2(bestPeak.frequency / this.baseFrequency);
            this.userSemitones.set(semitones);
          } else {
            // Frequency detected but outside training range
            this.userFrequency.set(null);
            this.userSemitones.set(null);
          }
        } else {
          // No valid signal detected
          this.userFrequency.set(null);
          this.userSemitones.set(null);
        }
      } catch (error) {
        console.error('Error in pitch detection:', error);
        this.stopPitchDetection();
        return;
      }

      this.animationFrameId = requestAnimationFrame(detectPitch);
    };

    detectPitch();
  }

  private isLocalPeak(dataArray: Uint8Array, index: number, bufferLength: number): boolean {
    // Check if the value at index is a local peak (higher than neighbors)
    const value = dataArray[index];
    const windowSize = 3; // Check 3 bins on each side
    
    // Check left side
    for (let i = Math.max(0, index - windowSize); i < index; i++) {
      if (dataArray[i] >= value * 0.9) { // Allow 10% tolerance
        return false; // Not a peak if neighbor is similar or higher
      }
    }
    
    // Check right side
    for (let i = index + 1; i <= Math.min(bufferLength - 1, index + windowSize); i++) {
      if (dataArray[i] >= value * 0.9) { // Allow 10% tolerance
        return false; // Not a peak if neighbor is similar or higher
      }
    }
    
    return true;
  }

  getPitchPosition(semitones: number | null): number {
    if (semitones === null) return 50; // Default to middle
    // Map semitones to percentage: higher semitones = higher bottom % = higher on screen
    // Normalize to -12 to +12 semitone range, map to 5-95% range
    const normalized = (semitones - this.minSemitones) / (this.maxSemitones - this.minSemitones);
    return Math.max(5, Math.min(95, 5 + (normalized * 90)));
  }

  async playRandomNote(): Promise<void> {
    if (this.isPlaying()) return;

    this.isPlaying.set(true);

    // Randomize frequency within range
    const randomSemitones = Math.floor(
      Math.random() * (this.maxSemitones - this.minSemitones + 1)
    ) + this.minSemitones;
    const randomFreq = this.baseFrequency * Math.pow(2, randomSemitones / 12);
    
    this.targetFrequency.set(randomFreq);
    this.targetSemitones.set(randomSemitones);
    this.currentFrequency.set(randomFreq);

    await this.audioService.resume();

    const noteDuration = 2000; // 2 seconds

    this.audioService.playTone(randomFreq, noteDuration);

    setTimeout(() => {
      this.isPlaying.set(false);
      this.currentFrequency.set(null);
      // Keep target note visible after playing
    }, noteDuration);
  }

  async startRecording(): Promise<void> {
    if (this.isRecording()) {
      this.stopMicrophone();
      return;
    }

    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.microphoneStream = stream;

      // Create audio context for microphone
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.audioContext = audioContext;

      // Resume audio context (required for some browsers)
      if (audioContext.state !== 'running') {
        await audioContext.resume();
      }

      // Create analyser for microphone input
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.1; // Very low smoothing for real-time responsiveness
      
      source.connect(analyser);
      this.microphoneAnalyser = analyser;

      this.isRecording.set(true);
      
      // Start pitch detection loop
      this.startPitchDetection();
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  }

  stopMicrophone(): void {
    // Stop pitch detection first
    this.stopPitchDetection();
    
    if (this.microphoneStream) {
      this.microphoneStream.getTracks().forEach(track => track.stop());
      this.microphoneStream = null;
    }
    this.microphoneAnalyser = null;
    this.audioContext = null;
    this.isRecording.set(false);
    this.userFrequency.set(null);
    this.userSemitones.set(null);
  }
}
