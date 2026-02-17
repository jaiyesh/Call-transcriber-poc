class SpeakerCapture {
  constructor(onTranscript) {
    this.onTranscript = onTranscript; // (text, isFinal) => void
    this.stream = null;
    this.audioCtx = null;
    this.ws = null;
  }

  async start() {
    // Request tab/screen share with audio
    this.stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
    });

    const audioTracks = this.stream.getAudioTracks();
    if (audioTracks.length === 0) {
      this.stop();
      throw new Error('No audio track. Make sure you checked "Share audio" when sharing the tab.');
    }

    // Stop the video track immediately — we only need audio
    this.stream.getVideoTracks().forEach((t) => t.stop());

    // Set up AudioContext and Worklet
    this.audioCtx = new AudioContext();
    const sampleRate = this.audioCtx.sampleRate;

    await this.audioCtx.audioWorklet.addModule("/static/audio-processor.js");

    const source = this.audioCtx.createMediaStreamSource(
      new MediaStream(audioTracks)
    );
    const workletNode = new AudioWorkletNode(this.audioCtx, "audio-processor");

    // Do NOT connect to destination (avoids echo)
    source.connect(workletNode);

    // Open WebSocket
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    this.ws = new WebSocket(`${proto}//${location.host}/ws/transcribe`);

    this.ws.onopen = () => {
      // Send config as first message
      this.ws.send(JSON.stringify({ sample_rate: sampleRate }));
    };

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.text) {
        this.onTranscript(msg.text, msg.type === "final");
      }
    };

    this.ws.onerror = (err) => {
      console.error("WebSocket error:", err);
    };

    // Stream PCM from worklet to WebSocket
    workletNode.port.onmessage = (event) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(event.data);
      }
    };

    // If the user stops sharing from the browser chrome
    audioTracks[0].onended = () => {
      this.stop();
    };
  }

  stop() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }
}
