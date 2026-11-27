import { useState } from "react"
import type { StoreOffer } from "@/entities/store-list"

export function useComparison() {
  const [offers, setOffers] = useState<readonly StoreOffer[]>([])
  function toggle(offer: StoreOffer) {
    setOffers((current) => {
      if (current.some((item) => item.offer_id === offer.offer_id))
        return current.filter((item) => item.offer_id !== offer.offer_id)
      return current.length < 2 ? [...current, offer] : current
    })
  }
  return { offers, toggle, clear: () => setOffers([]) }
}
