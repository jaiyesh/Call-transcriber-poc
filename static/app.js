const micBox = document.getElementById("mic-transcript");
const speakerBox = document.getElementById("speaker-transcript");
const btnStart = document.getElementById("btn-start");
const btnStop = document.getElementById("btn-stop");
const statusEl = document.getElementById("status");

let micTranscriber = null;
let speakerCapture = null;

function appendTranscript(box, text, isFinal) {
  // Remove previous partial line if present
  const lastLine = box.querySelector(".partial");
  if (lastLine) {
    lastLine.remove();
  }

  const el = document.createElement("div");
  el.classList.add("line", isFinal ? "final" : "partial");
  el.textContent = text;
  box.appendChild(el);

  // Auto-scroll
  box.scrollTop = box.scrollHeight;
}

btnStart.addEventListener("click", async () => {
  btnStart.disabled = true;
  statusEl.textContent = "Starting...";

  try {
    // Mic transcription via Web Speech API
    micTranscriber = new MicTranscriber((text, isFinal) => {
      appendTranscript(micBox, text, isFinal);
    });
    micTranscriber.start();

    // Speaker capture via getDisplayMedia + Vosk backend
    speakerCapture = new SpeakerCapture((text, isFinal) => {
      appendTranscript(speakerBox, text, isFinal);
    });
    await speakerCapture.start();

    btnStop.disabled = false;
    statusEl.textContent = "Transcribing...";
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Error: " + err.message;
    btnStart.disabled = false;
    // Clean up anything that did start
    if (micTranscriber) {
      micTranscriber.stop();
      micTranscriber = null;
    }
    if (speakerCapture) {
      speakerCapture.stop();
      speakerCapture = null;
    }
  }
});

btnStop.addEventListener("click", () => {
  if (micTranscriber) {
    micTranscriber.stop();
    micTranscriber = null;
  }
  if (speakerCapture) {
    speakerCapture.stop();
    speakerCapture = null;
  }

  btnStart.disabled = false;
  btnStop.disabled = true;
  statusEl.textContent = "Stopped";
});
