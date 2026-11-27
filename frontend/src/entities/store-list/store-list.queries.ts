import { useQuery } from "@tanstack/react-query"
import { api, type components, unwrap } from "@/shared/api"

export type StoreOffer = components["schemas"]["OfferResponse"]

export function useStoreOffers(query: string) {
  return useQuery({
    queryKey: ["store-offers", query],
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/catalog/offers", { params: { query: query ? { q: query } : {} }, signal }),
      ),
    retry: false,
  })
}
