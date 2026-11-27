import { useMutation } from "@tanstack/react-query"
import { api, type paths, unwrap } from "@/shared/api"

type TurnOperation = paths["/api/v1/consultations/turns"]["post"]

export type TurnRequest = TurnOperation["requestBody"]["content"]["application/json"]
export type TurnResponse = TurnOperation["responses"][200]["content"]["application/json"]

export function useSendTurn() {
  return useMutation({
    mutationFn: (body: TurnRequest) => unwrap(api.POST("/api/v1/consultations/turns", { body })),
    retry: false,
  })
}
