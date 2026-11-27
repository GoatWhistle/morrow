import { useRef, useState } from "react"
import { ApiError } from "@/shared/api"
import { useLocale } from "@/shared/i18n"
import { type TurnRequest, type TurnResponse, useSendTurn } from "./consultation.queries"
import { useManagerHandoff } from "./use-manager-handoff"

export interface CompletedTurn {
  readonly request: TurnRequest
  readonly response: TurnResponse
}

export const MESSAGE_LIMIT = 2000

export function useConsultation(viewer: string) {
  const { locale } = useLocale()
  const [turns, setTurns] = useState<CompletedTurn[]>([])
  const [draft, setDraft] = useState("")
  const [active, setActive] = useState<TurnRequest | null>(null)
  const mutation = useSendTurn()
  const handoff = useManagerHandoff(viewer)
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
        if (response.kind === "handoff") handoff.activate(response.session_id)
      },
      onSettled() {
        inFlight.current = false
      },
    })
  }

  function submit(answer = draft) {
    const message = answer.trim()
    if (active || !message || message.length > MESSAGE_LIMIT || inFlight.current) return
    if (handoff.view) {
      if (handoff.send(message)) setDraft("")
      return
    }
    send({
      message,
      locale,
      session_id: lastTurn?.session_id ?? null,
      turn_id: crypto.randomUUID(),
    })
    setDraft("")
  }

  function restart() {
    if (inFlight.current || handoff.pending) return
    setTurns([])
    setActive(null)
    setDraft("")
    mutation.reset()
    handoff.reset()
  }

  function prepareProduct(message: string) {
    if (inFlight.current || handoff.pending || handoff.view?.status === "closed") return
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
    started: Boolean(turns.length || active || handoff.view),
    readOnly: Boolean(
      active ||
        (handoff.view &&
          (!handoff.view.status || handoff.view.status === "closed" || handoff.view.outgoing)),
    ),
    pending: mutation.isPending || handoff.pending,
    handoff: handoff.view,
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
