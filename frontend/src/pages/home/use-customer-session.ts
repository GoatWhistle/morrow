import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, unwrap } from "@/shared/api"

const sessionKey = ["customer-session"] as const
const sessionPath = "/api/v1/customer/session"

export function useCustomerSession() {
  const client = useQueryClient()
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: ({ signal }) => unwrap(api.GET(sessionPath, { signal })),
    staleTime: 0,
  })
  const change = useMutation({
    mutationFn: (signedIn: boolean) =>
      unwrap(signedIn ? api.DELETE(sessionPath) : api.POST(sessionPath)),
    onMutate: () => client.cancelQueries({ queryKey: sessionKey }),
    onSuccess: (data) => client.setQueryData(sessionKey, data),
  })
  const id = session.data?.session_id ?? null

  return {
    id,
    account: session.data?.demo_available
      ? {
          signedIn: id !== null,
          pending: change.isPending,
          failed: change.isError,
          toggle: () => change.mutate(id !== null),
        }
      : undefined,
  }
}
