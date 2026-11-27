import { useRef, useState } from "react"
import { ApiError } from "@/shared/api"
import { useLocale } from "@/shared/i18n"
import { type TurnRequest, type TurnResponse, useSendTurn } from "./consultation.queries"

export interface CompletedTurn {
  readonly request: TurnRequest
  readonly response: TurnResponse
}

export const MESSAGE_LIMIT = 2000

export function useConsultation() {
  const { locale } = useLocale()
  const [turns, setTurns] = useState<CompletedTurn[]>([])
  const [draft, setDraft] = useState("")
  const [active, setActive] = useState<TurnRequest | null>(null)
  const mutation = useSendTurn()
  const inFlight = useRef(false)
  const lastTurn = turns.at(-1)?.response
  const canEditFailed =
    mutation.error instanceof ApiError && mutation.error.code === "model_failure"

  function send(request: TurnRequest) {
    if (inFlight.current) return
    inFlight.current = true
    setActive(request)
    mutation.mutate(request, {
      onSuccess(response) {
        setTurns((previous) => [...previous, { request, response }])
        setActive(null)
      },
      onSettled() {
        inFlight.current = false
      },
    })
  }

  function submit(answer = draft) {
    const message = answer.trim()
    if (active || !message || message.length > MESSAGE_LIMIT || inFlight.current) return
    send({
      message,
      locale,
      session_id: lastTurn?.session_id ?? null,
      turn_id: crypto.randomUUID(),
    })
    setDraft("")
  }

  function restart() {
    if (inFlight.current) return
    setTurns([])
    setActive(null)
    setDraft("")
    mutation.reset()
  }

  function prepareProduct(message: string) {
    if (inFlight.current) return
    if (active) {
      setActive(null)
      mutation.reset()
    }
    setDraft(message)
  }

  function editFailed() {
    if (!active || !canEditFailed || inFlight.current) return
    setDraft(active.message)
    setActive(null)
    mutation.reset()
  }

  return {
    turns,
    lastTurn,
    draft,
    setDraft,
    active,
    pending: mutation.isPending,
    error: mutation.error,
    submit,
    canEditFailed,
    prepareProduct,
    editFailed,
    retry: () => {
      if (active) send(active)
    },
    restart,
  }
}
