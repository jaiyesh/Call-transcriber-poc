FROM python:3.11-slim

WORKDIR /app

# Install system dependencies (libatomic required by Vosk)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libatomic1 wget unzip \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Download Vosk small English model at build time (without importing vosk)
RUN wget -q https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip -O /tmp/model.zip \
    && unzip -q /tmp/model.zip -d /app \
    && rm /tmp/model.zip

# Copy application code
COPY server.py .
COPY static/ static/

EXPOSE 8000

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
