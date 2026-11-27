const SAMPLE_RATE = 16_000
const WAV_HEADER_SIZE = 44
const BASE64_CHUNK_SIZE = 16_384

export function canRecordVoice(): boolean {
  return (
    typeof globalThis.navigator?.mediaDevices?.getUserMedia === "function" &&
    typeof globalThis.MediaRecorder === "function" &&
    typeof globalThis.OfflineAudioContext === "function"
  )
}

function release(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop()
}

function openMeter(): AudioContext | null {
  try {
    const context = new AudioContext()
    void context.resume().catch(() => undefined)
    return context
  } catch {
    return null
  }
}

function connectMeter(context: AudioContext | null, stream: MediaStream): AnalyserNode | null {
  if (context === null) return null
  try {
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    context.createMediaStreamSource(stream).connect(analyser)
    return analyser
  } catch {
    return null
  }
}

export async function startVoiceRecording(maxSeconds: number, signal: AbortSignal) {
  let context = openMeter()
  let media: MediaStream | undefined

  function closeMeter() {
    signal.removeEventListener("abort", closeMeter)
    if (context && context.state !== "closed") void context.close().catch(() => undefined)
    context = null
  }

  signal.addEventListener("abort", closeMeter, { once: true })
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
    media = stream
    signal.throwIfAborted()
    const recorder = new MediaRecorder(stream)
    const analyser = connectMeter(context, stream)
    let timer: ReturnType<typeof setTimeout>

    function stop() {
      if (recorder.state !== "inactive") recorder.stop()
    }

    function cleanup() {
      signal.removeEventListener("abort", stop)
      clearTimeout(timer)
      closeMeter()
      release(stream)
    }

    const recording = new Promise<Blob>((resolve, reject) => {
      const chunks: Blob[] = []
      recorder.addEventListener("dataavailable", (event) => chunks.push(event.data))
      recorder.addEventListener("stop", () => {
        cleanup()
        resolve(new Blob(chunks, { type: recorder.mimeType }))
      })
      recorder.addEventListener("error", (error) => {
        cleanup()
        reject(error)
      })
    })
    recorder.start()
    timer = setTimeout(stop, maxSeconds * 1000)
    signal.addEventListener("abort", stop, { once: true })
    return { analyser, stop, recording }
  } catch (error) {
    closeMeter()
    if (media) release(media)
    throw error
  }
}

function waveBytes(samples: Float32Array): Uint8Array {
  const dataSize = samples.length * 2
  const wav = new Uint8Array(WAV_HEADER_SIZE + dataSize)
  const fields = new DataView(wav.buffer)
  wav.set([82, 73, 70, 70], 0)
  fields.setUint32(4, wav.byteLength - 8, true)
  wav.set([87, 65, 86, 69, 102, 109, 116, 32], 8)
  fields.setUint32(16, 16, true)
  fields.setUint16(20, 1, true)
  fields.setUint16(22, 1, true)
  fields.setUint32(24, SAMPLE_RATE, true)
  fields.setUint32(28, SAMPLE_RATE * 2, true)
  fields.setUint16(32, 2, true)
  fields.setUint16(34, 16, true)
  wav.set([100, 97, 116, 97], 36)
  fields.setUint32(40, dataSize, true)
  for (const [index, sample] of samples.entries()) {
    const normalized = Math.max(-1, Math.min(1, sample))
    fields.setInt16(WAV_HEADER_SIZE + index * 2, normalized * 32767, true)
  }
  return wav
}

export async function encodeVoiceRecording(audio: Blob, maxSeconds: number): Promise<string> {
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE)
  const decoded = await context.decodeAudioData(await audio.arrayBuffer())
  const frames = decoded.getChannelData(0).subarray(0, SAMPLE_RATE * maxSeconds)
  const bytes = waveBytes(frames)
  let binary = ""
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + BASE64_CHUNK_SIZE))
  }
  return btoa(binary)
}
