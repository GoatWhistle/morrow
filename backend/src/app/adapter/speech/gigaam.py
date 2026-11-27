import asyncio
from importlib import import_module
from pathlib import Path
from typing import Protocol, cast

from app.domain.errors import SpeechUnavailable
from app.usecase.speech import SAMPLE_RATE

MODEL = "gigaam-v3-e2e-ctc"
MODEL_FILES = ("config.json", "v3_e2e_ctc.int8.onnx", "v3_e2e_ctc_vocab.txt")


class OnnxModel(Protocol):
    def recognize(self, waveform: object, *, sample_rate: int) -> str: ...


class GigaAM:
    def __init__(self, model_dir: str) -> None:
        directory = Path(model_dir)
        for name in MODEL_FILES:
            if not (directory / name).is_file():
                raise ValueError(f"GIGAAM_MODEL_DIR is missing {name}")
        self._numpy = import_module("numpy")
        runtime = import_module("onnxruntime")
        runtime.disable_telemetry_events()
        options = runtime.SessionOptions()
        options.intra_op_num_threads = 4
        library = import_module("onnx_asr")
        self._model = cast(
            OnnxModel,
            library.load_model(
                MODEL,
                directory,
                quantization="int8",
                sess_options=options,
                providers=["CPUExecutionProvider"],
            ),
        )
        self._lock = asyncio.Lock()

    def _recognize(self, samples: bytes) -> str:
        waveform = self._numpy.frombuffer(samples, dtype="<i2").astype("float32") / 32768
        return self._model.recognize(waveform, sample_rate=SAMPLE_RATE)

    async def recognize(self, samples: bytes) -> str:
        if self._lock.locked():
            raise SpeechUnavailable()
        async with self._lock:
            try:
                return await asyncio.to_thread(self._recognize, samples)
            except (RuntimeError, ValueError):
                raise SpeechUnavailable() from None
