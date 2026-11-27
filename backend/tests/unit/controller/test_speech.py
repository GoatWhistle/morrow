import wave
from base64 import b64encode
from dataclasses import replace
from io import BytesIO

from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import Settings
from app.usecase.speech import MAX_FRAMES, MAX_SECONDS, SAMPLE_RATE, SpeechTranscription


class Recognizer:
    async def recognize(self, samples: bytes) -> str:
        assert len(samples) == 320
        return " Test transcript. "


def audio(frames: int, channels: int = 1) -> str:
    data = BytesIO()
    with wave.open(data, "wb") as stream:
        stream.setparams((channels, 2, SAMPLE_RATE, frames, "NONE", ""))
        stream.writeframes(bytes(frames * channels * 2))
    return b64encode(data.getvalue()).decode()


def test_speech_requires_a_configured_recognizer() -> None:
    with TestClient(create_app(Settings())) as client:
        status = client.get("/api/v1/speech")
        transcription = client.post("/api/v1/speech/transcriptions", json={"audio": "broken"})

    assert status.json() == {"available": False, "max_seconds": MAX_SECONDS}
    assert transcription.status_code == 503


def test_transcription_accepts_bounded_pcm_and_disables_caching() -> None:
    app = create_app(Settings())
    with TestClient(app) as client:
        app.state.providers = replace(app.state.providers, speech=SpeechTranscription(Recognizer()))
        url = "/api/v1/speech/transcriptions"
        result = client.post(url, json={"audio": audio(160)})
        invalid = [
            client.post(url, json={"audio": data})
            for data in ("not base64!", audio(160, 2), audio(MAX_FRAMES + 1))
        ]
        unexpected_encoding = client.post(
            url, content='{"audio":"test"}', headers={"Content-Type": "text/plain"}
        )

    assert result.json() == {"text": "Test transcript."}
    assert result.headers["Cache-Control"] == "no-store"
    assert all(item.status_code == 422 for item in [*invalid, unexpected_encoding])
