export interface AudioInstrument {
  motif: number[]; // Rhythmic pattern - 0 = rest, 1+ = play
  instrumentType?: string; // 'kick', 'snare', etc. or instrument name
  // Optional: future additions for pitch, velocity, etc.
}

export interface AudioPlaybackData {
  tempo: number;
  timeSignature: number;
  measures: number;
  instruments: AudioInstrument[];
}

export class AudioEngine {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isPlaying = false;

  // Create audio context
  constructor() {
    try {
      this.audioContext = new AudioContext();
    } catch (error) {
      console.error('Failed to create AudioContext:', error);
    }
  }

  // Play audio instructions on loop
  async play(data: AudioPlaybackData): Promise<void> {
    if (!this.audioContext) {
      console.error('AudioContext not available');
      return;
    }

    // Stop any current playback
    if (this.isPlaying) {
      this.stop();
    }

    try {
      // Calculate buffer length based on measures and tempo
      const beatsPerMeasure = this.getBeatsPerMeasure(data.timeSignature);
      const stepsPerMeasure = this.getStepsPerMeasure(data.timeSignature);
      const totalSteps = data.measures * stepsPerMeasure;
      const beatDuration = 60 / data.tempo; // seconds per beat
      const stepDuration = beatDuration / (stepsPerMeasure / beatsPerMeasure); // seconds per step
      const bufferLength = totalSteps * stepDuration;

      // Create buffer
      const sampleRate = this.audioContext.sampleRate;
      const length = Math.floor(bufferLength * sampleRate);
      const buffer = this.audioContext.createBuffer(
        data.instruments.length,
        length,
        sampleRate
      );

      // Render each instrument to the buffer
      for (let instIdx = 0; instIdx < data.instruments.length; instIdx++) {
        const instrument = data.instruments[instIdx];
        const channelData = buffer.getChannelData(instIdx);
        
        // Render instrument using motif pattern
        this.renderInstrument(
          channelData,
          instrument.motif,
          instrument.instrumentType,
          totalSteps,
          sampleRate,
          stepDuration
        );
      }

      // Create source and play
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(this.audioContext.destination);
      source.start(0);

      this.currentSource = source;
      this.isPlaying = true;
    } catch (error) {
      console.error('Failed to play audio:', error);
    }
  }

  // Stop playback
  stop(): void {
    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
      this.isPlaying = false;
    }
  }

  // Helper: get beats per measure from time signature index
  private getBeatsPerMeasure(timeSignatureIndex: number): number {
    const beats = [2, 3, 4, 5, 6, 7, 9, 12]; // beats per measure
    return beats[timeSignatureIndex] || 4;
  }

  // Helper: get steps per measure from time signature index
  private getStepsPerMeasure(timeSignatureIndex: number): number {
    const steps = [8, 12, 16, 20, 12, 14, 18, 24]; // steps per measure
    return steps[timeSignatureIndex] || 16;
  }

  // Render an instrument to buffer channel
  private renderInstrument(
    channelData: Float32Array,
    motif: number[],
    instrumentType: string | undefined,
    totalSteps: number,
    sampleRate: number,
    stepDuration: number
  ): void {
    const samplesPerStep = Math.floor(stepDuration * sampleRate);
    const motifLength = motif.length;
    
    // Repeat the motif pattern across all steps
    // Always use full motif length, even if some steps are 0
    for (let step = 0; step < totalSteps; step++) {
      const motifIndex = step % motifLength;
      
      if (motif[motifIndex] > 0) {
        // Play a drum sound at this step
        const startSample = step * samplesPerStep;
        
        // Generate different sounds based on drum type
        this.renderDrumSound(
          channelData,
          startSample,
          instrumentType,
          sampleRate
        );
      }
    }
  }

  // Render a specific drum sound
  private renderDrumSound(
    channelData: Float32Array,
    startSample: number,
    instrumentType: string | undefined,
    sampleRate: number
  ): void {
    const duration = 0.1; // 100ms max duration
    const samples = Math.floor(duration * sampleRate);
    
    switch (instrumentType) {
      case 'kick':
        // Low frequency thump with quick decay
        for (let i = 0; i < Math.min(samples, channelData.length - startSample); i++) {
          const t = i / sampleRate;
          const freq = 60; // Low frequency
          const amp = Math.exp(-t * 20) * 0.5; // Quick exponential decay
          channelData[startSample + i] = amp * Math.sin(2 * Math.PI * freq * t);
        }
        break;
        
      case 'snare':
        // Sharp attack with noise
        for (let i = 0; i < Math.min(samples, channelData.length - startSample); i++) {
          const t = i / sampleRate;
          const amp = Math.exp(-t * 30) * 0.4;
          // Mix sine tone with noise for snare-like sound
          const tone = Math.sin(2 * Math.PI * 200 * t);
          const noise = (Math.random() * 2 - 1) * 0.3;
          channelData[startSample + i] = amp * (tone + noise);
        }
        break;
        
      case 'hat':
        // High frequency open hat with noise and quick decay
        for (let i = 0; i < Math.min(samples / 2, channelData.length - startSample); i++) {
          const t = i / sampleRate;
          const amp = Math.exp(-t * 40) * 0.35;
          // Mix high frequency tone with white noise for metallic sound
          const highTone = Math.sin(2 * Math.PI * 8000 * t) + Math.sin(2 * Math.PI * 12000 * t) * 0.5;
          const noise = (Math.random() * 2 - 1) * 0.4;
          channelData[startSample + i] = amp * (highTone * 0.4 + noise * 0.6);
        }
        break;
        
      case 'tick':
        // Very short, high-pitched click
        for (let i = 0; i < Math.min(samples / 4, channelData.length - startSample); i++) {
          const t = i / sampleRate;
          const freq = 12000;
          const amp = Math.exp(-t * 100) * 0.2;
          channelData[startSample + i] = amp * Math.sin(2 * Math.PI * freq * t);
        }
        break;
        
      default:
        // Generic click for unknown types
        for (let i = 0; i < Math.min(samples / 2, channelData.length - startSample); i++) {
          const t = i / sampleRate;
          const amp = Math.exp(-t * 40) * 0.3;
          channelData[startSample + i] = amp * (Math.random() * 2 - 1);
        }
    }
  }
}

