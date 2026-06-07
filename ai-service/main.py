from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import tempfile
import os
import io
import soundfile as sf

_ai_semaphore = asyncio.Semaphore(1)


@asynccontextmanager
async def lifespan(app: FastAPI):
    from faster_whisper import WhisperModel

    try:
        app.state.whisper = WhisperModel(
            "base",
            device="cpu",
            compute_type="int8"
        )
        print("Whisper loaded on CPU")
    except Exception as e:
        print(f"Whisper load failed: {e}")
        app.state.whisper = None

    try:
        from kokoro_onnx import Kokoro
        kokoro_model = "kokoro-v0_19.onnx"
        kokoro_voices = "voices.bin"
        if os.path.exists(kokoro_model) and os.path.exists(kokoro_voices):
            app.state.kokoro = Kokoro(kokoro_model, kokoro_voices)
            app.state.tts_engine = "kokoro"
            print("Kokoro TTS loaded")
        else:
            raise FileNotFoundError("Kokoro model files not found")
    except Exception as e:
        print(f"Kokoro unavailable ({e}), trying pyttsx3...")
        try:
            import pyttsx3
            engine = pyttsx3.init()
            engine.stop()
            app.state.tts_engine = "pyttsx3"
            print("pyttsx3 TTS loaded (fallback)")
        except Exception as e2:
            print(f"pyttsx3 also failed ({e2}), using gTTS...")
            app.state.tts_engine = "gtts"
            print("gTTS loaded (online fallback)")

    yield


app = FastAPI(title="AI Recruiter - AI Microservice", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:3000", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "whisper": "loaded" if hasattr(app.state, "whisper") and app.state.whisper else "not_loaded",
        "tts": app.state.tts_engine if hasattr(app.state, "tts_engine") else "not_loaded"
    }


@app.post("/transcribe")
async def transcribe(audio_file: UploadFile = File(...)):
    """
    Accepts audio file (WAV preferred), returns transcribed text.
    """
    async with _ai_semaphore:
        audio_bytes = await audio_file.read()

        print("Received bytes:", len(audio_bytes))
        print("Content-Type:", audio_file.content_type)

        with tempfile.NamedTemporaryFile(
            suffix=".webm",
            delete=False
        ) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        text = ""
        try:
            if app.state.whisper is None:
                return {"text": "[Whisper not loaded]"}

            segments, info = app.state.whisper.transcribe(
                tmp_path,
                language="en",
                beam_size=1,
                vad_filter=True
            )
            text = " ".join(s.text for s in segments).strip()
        finally:
            try:
                os.unlink(tmp_path)
            except Exception:
                pass

    return {"text": text}



class SynthRequest(BaseModel):
    text: str


@app.post("/synthesize")
async def synthesize(req: SynthRequest):
    """
    Accepts text, returns audio/wav bytes using TTS.
    """
    async with _ai_semaphore:
        buf = io.BytesIO()

        if getattr(app.state, "tts_engine", None) == "kokoro":
            samples, sr = app.state.kokoro.create(
                req.text, voice="af_heart",
                speed=1.0, lang="en-us"
            )
            sf.write(buf, samples, sr, format="WAV")

        elif getattr(app.state, "tts_engine", None) == "pyttsx3":
            import pyttsx3
            engine = pyttsx3.init()
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as t:
                tp = t.name
            try:
                engine.save_to_file(req.text, tp)
                engine.runAndWait()
                with open(tp, "rb") as f:
                    buf.write(f.read())
            finally:
                try:
                    os.unlink(tp)
                except Exception:
                    pass

        elif getattr(app.state, "tts_engine", None) == "gtts":
            from gtts import gTTS
            import tempfile
            tts = gTTS(text=req.text, lang="en")
            with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as t:
                tp = t.name
            try:
                tts.save(tp)
                try:
                    data, sr = sf.read(tp)
                    sf.write(buf, data, sr, format="WAV")
                except Exception:
                    with open(tp, "rb") as f:
                        buf.write(f.read())
                    return Response(content=buf.getvalue(), media_type="audio/mpeg")
            finally:
                try:
                    os.unlink(tp)
                except Exception:
                    pass
        else:
            import wave, struct
            sample_rate = 16000
            duration = 1
            with wave.open(buf, 'w') as wav_file:
                wav_file.setnchannels(1)
                wav_file.setsampwidth(2)
                wav_file.setframerate(sample_rate)
                wav_file.writeframes(struct.pack('<' + 'h' * (sample_rate * duration), *([0] * sample_rate * duration)))

        return Response(content=buf.getvalue(), media_type="audio/wav")