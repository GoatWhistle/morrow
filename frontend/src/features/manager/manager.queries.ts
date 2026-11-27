import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError, api, type components, unwrap } from "@/shared/api"

export type TicketSummary = components["schemas"]["TicketSummaryResponse"]
export type ManagerTicket = components["schemas"]["ManagerTicketResponse"]
export type CustomerPurchase = components["schemas"]["PurchaseContextResponse"]
export type ReplyMessage = components["schemas"]["ChatMessageRequest"]

export interface ManagerSession {
  readonly key: string
  readonly scope: string
}

type TicketAction =
  | { readonly type: "join" | "close" }
  | { readonly type: "reply"; readonly body: ReplyMessage }

const POLL_MS = 2_000

export const managerKeys = {
  session: (scope: string) => ["manager", scope] as const,
  queue: (scope: string) => ["manager", scope, "queue"] as const,
  ticket: (scope: string, id: string) => ["manager", scope, "ticket", id] as const,
}

export function isManagerAccessDenied(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403)
}

function authorization(key: string) {
  return key ? { Authorization: `Bearer ${key}` } : {}
}

export function useManagerMode() {
  return useQuery({
    queryKey: ["manager-mode"],
    queryFn: ({ signal }) => unwrap(api.GET("/api/v1/manager/tickets/access", { signal })),
  })
}

function queueRequest(key: string, signal?: AbortSignal) {
  return unwrap(
    api.GET("/api/v1/manager/tickets", { headers: authorization(key), signal: signal ?? null }),
  )
}

export function useManagerAccess() {
  return useMutation({ mutationFn: (key: string) => queueRequest(key) })
}

export function useManagerQueue(session: ManagerSession) {
  return useQuery({
    queryKey: managerKeys.queue(session.scope),
    queryFn: ({ signal }) => queueRequest(session.key, signal),
    refetchInterval: ({ state }) => (isManagerAccessDenied(state.error) ? false : POLL_MS),
  })
}

export function useManagerTicket(session: ManagerSession, id: string) {
  return useQuery({
    queryKey: managerKeys.ticket(session.scope, id),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/manager/tickets/{session_id}", {
          params: { path: { session_id: id } },
          headers: authorization(session.key),
          signal,
        }),
      ),
    refetchInterval: ({ state }) =>
      isManagerAccessDenied(state.error) || state.data?.summary.status === "closed"
        ? false
        : POLL_MS,
  })
}

export function useManagerTicketAction(session: ManagerSession, id: string) {
  const cache = useQueryClient()
  const queryKey = managerKeys.ticket(session.scope, id)
  return useMutation({
    mutationFn: (action: TicketAction) => {
      const options = {
        params: { path: { session_id: id } },
        headers: authorization(session.key),
      }
      switch (action.type) {
        case "join":
          return unwrap(api.POST("/api/v1/manager/tickets/{session_id}/join", options))
        case "close":
          return unwrap(api.POST("/api/v1/manager/tickets/{session_id}/close", options))
        case "reply":
          return unwrap(
            api.POST("/api/v1/manager/tickets/{session_id}/messages", {
              ...options,
              body: action.body,
            }),
          )
      }
    },
    onSuccess: async (ticket) => {
      await cache.cancelQueries({ queryKey })
      cache.setQueryData(queryKey, ticket)
      void cache.invalidateQueries({ queryKey: managerKeys.queue(session.scope) })
    },
    onError: () => {
      void cache.invalidateQueries({ queryKey })
    },
  })
}
