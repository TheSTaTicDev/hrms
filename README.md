# Setup and Run

## Prerequisites

Install:

- .NET 8 SDK
- PostgreSQL
- Python 3.10+
- Node.js 18+
- Ollama

---

## Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE airecruiter;
```

Update `AIRecruiter.API/appsettings.json` if your PostgreSQL credentials are different.

---

## Ollama Setup

Pull the required model:

```bash
ollama pull qwen2.5:3b
```

Verify:

```bash
curl http://localhost:11434/api/tags
```

---

## AI Service Setup

```bash
cd ai-service

python -m venv venv

# Windows
venv\Scripts\activate

pip install fastapi "uvicorn[standard]" faster-whisper soundfile numpy python-multipart httpx pydantic

pip install kokoro-onnx
# or
pip install pyttsx3
# or
pip install gTTS
```

If using Kokoro TTS, place the following files inside `ai-service`:

- kokoro-v0_19.onnx
- voices.bin

Run:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

## Backend Setup

```bash
cd AIRecruiter.API

dotnet restore

dotnet run
```

---

## Frontend Setup

```bash
cd ai-recruiter-ui

npm install

npm run dev
```

---

## Run Order

Start services in this order:

1. Ollama
2. AI Service
3. Backend API
4. Frontend

---

## Commands

### Terminal 1

```bash
cd ai-service

venv\Scripts\activate

uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Terminal 2

```bash
cd AIRecruiter.API

dotnet run
```

### Terminal 3

```bash
cd ai-recruiter-ui

npm run dev
```

---

## URLs

Frontend:

```text
http://localhost:3000
```

Backend:

```text
http://localhost:5000
```

AI Service:

```text
http://localhost:8000
```

Ollama:

```text
http://localhost:11434
```