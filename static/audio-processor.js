// AudioWorkletProcessor — runs on the audio rendering thread.
// Converts Float32 samples to Int16 PCM and buffers before posting.

class AudioProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = [];
    this.bufferThreshold = 4096; // samples before flushing
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;

    const channelData = input[0]; // mono: first channel
    if (!channelData) return true;

    for (let i = 0; i < channelData.length; i++) {
      this.buffer.push(channelData[i]);
    }

    if (this.buffer.length >= this.bufferThreshold) {
      const int16 = new Int16Array(this.buffer.length);
      for (let i = 0; i < this.buffer.length; i++) {
        const s = Math.max(-1, Math.min(1, this.buffer[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      this.port.postMessage(int16.buffer, [int16.buffer]);
      this.buffer = [];
    }

    return true;
  }
}

registerProcessor("audio-processor", AudioProcessor);
