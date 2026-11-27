import { type ReactNode, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { useInputModality } from "@/shared/motion"
import { Campaigns } from "./campaigns"
import { OfferShelf } from "./offer-shelf"
import { type DemoAccount, ShopHeader } from "./shop-header"
import styles from "./storefront.module.css"

export interface StorefrontProps {
  readonly account?: DemoAccount | undefined
  readonly onAsk: (offer: { readonly id: string; readonly name: string }) => void
  readonly preferences: ReactNode
}

export function Storefront({ account, onAsk, preferences }: StorefrontProps) {
  const [params, setParams] = useSearchParams()
  const query = (params.get("q") ?? "").trim().slice(0, 200)
  const catalog = Boolean(query) || params.get("view") === "catalog"
  const [draft, setDraft] = useState(query)
  useEffect(() => setDraft(query), [query])
  const shelf = useRef<HTMLHeadingElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const modality = useInputModality()

  function openCatalog(value: string) {
    const term = value.trim().slice(0, 200)
    setDraft(term)
    setParams(term ? { q: term } : { view: "catalog" }, { preventScrollReset: true })
    requestAnimationFrame(() => shelf.current?.focus())
  }

  function home() {
    setDraft("")
    setParams({}, { preventScrollReset: true })
    top.current?.scrollIntoView({ block: "start" })
  }

  return (
    <div
      className={styles.shop}
      ref={top}
      data-instant={modality.instant || undefined}
      onKeyDownCapture={modality.onKeyDown}
      onPointerDownCapture={modality.onPointerDown}
    >
      <div className={styles.inner}>
        <ShopHeader
          account={account}
          instant={modality.instant}
          draft={draft}
          onDraft={setDraft}
          onSearch={openCatalog}
          onHome={home}
          preferences={preferences}
        />
        {catalog ? null : <Campaigns />}
        <OfferShelf
          instant={modality.instant}
          query={query}
          catalog={catalog}
          heading={shelf}
          onBrowse={() => openCatalog("")}
          onHome={home}
          onAsk={onAsk}
        />
      </div>
    </div>
  )
}
