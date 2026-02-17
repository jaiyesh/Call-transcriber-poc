class MicTranscriber {
  constructor(onTranscript) {
    this.onTranscript = onTranscript; // (text, isFinal) => void
    this.recognition = null;
    this.running = false;
  }

  start() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      throw new Error("SpeechRecognition not supported. Use Chrome or Edge.");
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = "en-US";
    this.running = true;

    this.recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (text) {
          this.onTranscript(text, result.isFinal);
        }
      }
    };

    this.recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      console.warn("SpeechRecognition error:", event.error);
    };

    // Chrome stops recognition after silence; auto-restart
    this.recognition.onend = () => {
      if (this.running) {
        try {
          this.recognition.start();
        } catch (_) {
          // ignore if already started
        }
      }
    };

    this.recognition.start();
  }

  stop() {
    this.running = false;
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }
  }
}
