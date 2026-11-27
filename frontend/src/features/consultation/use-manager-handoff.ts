import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { api, type components, type paths, unwrap } from "@/shared/api"

type HandoffThread = components["schemas"]["CustomerHandoffResponse"]
type MessageOperation = paths["/api/v1/consultations/handoff/messages"]["post"]
type OutgoingMessage = MessageOperation["requestBody"]["content"]["application/json"]

interface SendMessage {
  readonly sessionId: string
  readonly body: OutgoingMessage
}

export interface ManagerHandoffView {
  readonly status: HandoffThread["status"] | undefined
  readonly messages: HandoffThread["messages"]
  readonly outgoing: OutgoingMessage | null
  readonly threadError: unknown
  readonly sendError: unknown
  readonly retryMessage: () => void
  readonly refresh: () => void
}

const SESSION_KEY = "morrow.manager-session"
const POLL_INTERVAL = 2000

function restoreSession(storageKey: string) {
  try {
    return sessionStorage.getItem(storageKey)
  } catch {
    return null
  }
}

function persistSession(storageKey: string, sessionId: string | null) {
  try {
    if (sessionId) sessionStorage.setItem(storageKey, sessionId)
    else sessionStorage.removeItem(storageKey)
  } catch {
    return
  }
}

function threadKey(viewer: string, sessionId: string | null) {
  return ["consultation", "handoff", viewer, sessionId] as const
}

function sessionParams(sessionId: string) {
  return { header: { "X-Consultation-Session": sessionId } }
}

export function useManagerHandoff(viewer: string) {
  const storageKey = `${SESSION_KEY}:${viewer}`
  const [sessionId, setSessionId] = useState(() => restoreSession(storageKey))
  const queryClient = useQueryClient()
  const inFlight = useRef(false)
  const thread = useQuery({
    queryKey: threadKey(viewer, sessionId),
    enabled: sessionId !== null,
    staleTime: 0,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/consultations/handoff", {
          params: sessionParams(sessionId ?? ""),
          signal,
        }),
      ),
    refetchInterval: ({ state }) => (state.data?.status === "closed" ? false : POLL_INTERVAL),
  })
  const mutation = useMutation({
    mutationFn: ({ sessionId, body }: SendMessage) =>
      unwrap(
        api.POST("/api/v1/consultations/handoff/messages", {
          body,
          params: sessionParams(sessionId),
        }),
      ),
    onSuccess: async (data, sent) => {
      const queryKey = threadKey(viewer, sent.sessionId)
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, data)
      void queryClient.invalidateQueries({ queryKey })
    },
    onError: (_error, sent) => {
      void queryClient.invalidateQueries({ queryKey: threadKey(viewer, sent.sessionId) })
    },
  })
  const status = thread.data?.status
  const messages = thread.data?.messages ?? []
  const attempted = mutation.variables
  const outgoing =
    attempted &&
    (mutation.isPending || mutation.isError) &&
    attempted.sessionId === sessionId &&
    !messages.some((message) => message.message_id === attempted.body.message_id)
      ? attempted.body
      : null

  function activate(next: string | null) {
    setSessionId(next)
    persistSession(storageKey, next)
  }

  function post(message: SendMessage) {
    if (inFlight.current || status === "closed") return false
    inFlight.current = true
    mutation.mutate(message, {
      onSettled: () => {
        inFlight.current = false
      },
    })
    return true
  }

  const view: ManagerHandoffView | null = sessionId
    ? {
        status,
        messages,
        outgoing,
        threadError: thread.error,
        sendError: outgoing ? mutation.error : null,
        retryMessage: () => {
          if (attempted && outgoing) post(attempted)
        },
        refresh: () => {
          void thread.refetch()
        },
      }
    : null

  return {
    view,
    pending: mutation.isPending,
    activate,
    send: (text: string) =>
      Boolean(
        sessionId &&
          status &&
          !outgoing &&
          post({ sessionId, body: { message_id: crypto.randomUUID(), text } }),
      ),
    reset: () => {
      activate(null)
      mutation.reset()
    },
  }
}
