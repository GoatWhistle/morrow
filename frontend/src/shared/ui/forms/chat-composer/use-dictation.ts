import { useMutation, useQuery } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { api, isApiError, unwrap } from "../../../api"
import type { MessageKey } from "../../../i18n"
import { canRecordVoice, encodeVoiceRecording, startVoiceRecording } from "./voice-recording"

type Phase = "idle" | "opening" | "recording" | "processing"

function captureError(error: unknown): MessageKey {
  if (isApiError(error, "empty_speech")) return "common:voice.empty"
  if (isApiError(error)) return "common:voice.failed"
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "common:voice.denied"
  }
  if (error instanceof DOMException && /^(NotFound|NotReadable)Error$/.test(error.name)) {
    return "common:voice.microphone"
  }
  return "common:voice.failed"
}

export function useDictation(
  blocked: boolean,
  draftVersion: number,
  onText: (text: string) => void,
) {
  const [phase, setPhase] = useState<Phase>("idle")
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const controller = useRef<AbortController>(null)
  const finish = useRef<(() => void) | null>(null)
  const accept = useRef(onText)
  const version = useRef(draftVersion)
  const status = useQuery({
    queryKey: ["speech-status"],
    queryFn: () => unwrap(api.GET("/api/v1/speech")),
    enabled: canRecordVoice(),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  })
  const { mutateAsync, reset } = useMutation({
    gcTime: 0,
    mutationFn: ({ audio, signal }: { audio: string; signal: AbortSignal }) =>
      unwrap(api.POST("/api/v1/speech/transcriptions", { body: { audio }, signal })),
  })

  useEffect(() => {
    accept.current = onText
  }, [onText])
  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => {
    if (version.current === draftVersion) return
    version.current = draftVersion
    controller.current?.abort()
    setError(null)
  }, [draftVersion])
  useEffect(() => {
    if (blocked) controller.current?.abort()
  }, [blocked])

  async function toggle() {
    if (finish.current) {
      finish.current()
      return
    }
    if (blocked || controller.current || !status.data?.available) return
    const maxSeconds = status.data.max_seconds
    const job = new AbortController()
    controller.current = job
    setError(null)
    setPhase("opening")
    try {
      const { analyser, stop, recording } = await startVoiceRecording(maxSeconds, job.signal)
      finish.current = stop
      setAnalyser(analyser)
      setPhase("recording")
      const blob = await recording
      job.signal.throwIfAborted()
      finish.current = null
      setAnalyser(null)
      setPhase("processing")
      const audio = await encodeVoiceRecording(blob, maxSeconds)
      job.signal.throwIfAborted()
      const { text } = await mutateAsync({ audio, signal: job.signal })
      if (!job.signal.aborted) accept.current(text)
    } catch (error) {
      if (!job.signal.aborted) setError(captureError(error))
    } finally {
      reset()
      controller.current = null
      finish.current = null
      setAnalyser(null)
      setPhase("idle")
    }
  }

  return {
    available: canRecordVoice() && Boolean(status.data?.available),
    phase,
    analyser,
    error,
    toggle,
    cancel: () => controller.current?.abort(),
  }
}
