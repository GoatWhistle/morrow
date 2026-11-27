import type { StoreOffer } from "@/entities/store-list"
import styles from "./offer-art.module.css"

type ArtTone = "sage" | "lilac" | "sky" | "sand"

const coverTones: Readonly<Record<string, ArtTone>> = {
  "4857": "sage",
  "413691": "sage",
  "127893": "lilac",
  "197958": "sky",
  "289515": "lilac",
  "398852": "sky",
  "398899": "sky",
  "399155": "sky",
  "435974": "sky",
  "489978": "sky",
  "505305": "sage",
  "513525": "lilac",
  "530229": "sky",
  "532652": "sage",
  "534895": "sand",
}

function productArtwork(offer: StoreOffer) {
  const tone = coverTones[offer.offer_id]
  if (tone) return { tone, src: `/store/${offer.offer_id}.webp` }
  if (offer.family === "MDaemon Messaging Server")
    return { tone: "lilac", src: "/store/mdaemon.webp" }
  if (offer.offer_id === "197365") return { tone: "lilac", src: "/store/communigate.webp" }
  return null
}

export function OfferArt({ offer }: { readonly offer: StoreOffer }) {
  const art = productArtwork(offer)
  const identity = offer.family || offer.name
  const initials = identity
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
  return (
    <div className={styles.art} data-tone={art?.tone} aria-hidden="true">
      {art ? (
        <img src={art.src} alt="" loading="lazy" decoding="async" width="180" height="160" />
      ) : (
        <span className={styles.initials}>{initials}</span>
      )}
    </div>
  )
}
