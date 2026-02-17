import json
import os

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from vosk import Model, KaldiRecognizer

MODEL_PATH = "vosk-model-small-en-us-0.15"

app = FastAPI()

# Load model once at startup
model: Model = None


@app.on_event("startup")
def load_model():
    global model
    if not os.path.exists(MODEL_PATH):
        raise RuntimeError(f"Vosk model not found at {MODEL_PATH}")
    model = Model(MODEL_PATH)
    print(f"Vosk model loaded from {MODEL_PATH}")


@app.get("/")
async def index():
    return FileResponse("static/index.html")


@app.websocket("/ws/transcribe")
async def transcribe(ws: WebSocket):
    await ws.accept()

    try:
        # First message: JSON config with sample_rate
        config_raw = await ws.receive_text()
        config = json.loads(config_raw)
        sample_rate = int(config.get("sample_rate", 48000))

        rec = KaldiRecognizer(model, sample_rate)
        rec.SetWords(False)

        while True:
            data = await ws.receive_bytes()

            if rec.AcceptWaveform(data):
                result = json.loads(rec.Result())
                text = result.get("text", "").strip()
                if text:
                    await ws.send_json({"type": "final", "text": text})
            else:
                partial = json.loads(rec.PartialResult())
                text = partial.get("partial", "").strip()
                if text:
                    await ws.send_json({"type": "partial", "text": text})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")


# Serve static files (must be after other routes)
app.mount("/static", StaticFiles(directory="static"), name="static")
