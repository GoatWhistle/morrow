import wave
from base64 import b64decode
from binascii import Error
from io import BytesIO
from typing import Protocol

from app.domain.errors import EmptySpeech, InvalidAudio

SAMPLE_RATE = 16_000
MAX_SECONDS = 20
MAX_FRAMES = SAMPLE_RATE * MAX_SECONDS
MAX_WAV_BYTES = MAX_FRAMES * 2 + 4096
MAX_BASE64_LENGTH = 4 * ((MAX_WAV_BYTES + 2) // 3)


class SpeechRecognizer(Protocol):
    async def recognize(self, samples: bytes) -> str: ...


def pcm_samples(encoded: str) -> bytes:
    try:
        data = b64decode(encoded, validate=True)
        if len(data) > MAX_WAV_BYTES:
            raise InvalidAudio()
        with wave.open(BytesIO(data), "rb") as audio:
            frames = audio.getnframes()
            if (
                audio.getnchannels() != 1
                or audio.getsampwidth() != 2
                or audio.getframerate() != SAMPLE_RATE
                or not 0 < frames <= MAX_FRAMES
            ):
                raise InvalidAudio()
            samples = audio.readframes(frames)
    except (Error, EOFError, ValueError, wave.Error):
        raise InvalidAudio() from None
    if len(samples) != frames * 2:
        raise InvalidAudio()
    return samples


class SpeechTranscription:
    def __init__(self, recognizer: SpeechRecognizer) -> None:
        self._recognizer = recognizer

    async def transcribe(self, audio: str) -> str:
        text = (await self._recognizer.recognize(pcm_samples(audio))).strip()
        if not text:
            raise EmptySpeech()
        return text
