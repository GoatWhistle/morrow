import type { RefObject } from "react"
import { useStoreOffers } from "@/entities/store-list"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { useLoadingIndicator } from "@/shared/motion"
import { Button, EmptyState, ErrorState, Skeleton } from "@/shared/ui"
import { ComparisonDock } from "./comparison/comparison-dock"
import { useComparison } from "./comparison/use-comparison"
import styles from "./offer-shelf.module.css"
import { OfferTile } from "./offer-tile"
import { ShopGlyph } from "./shop-glyph"

interface ShelfProps {
  readonly instant: boolean
  readonly query: string
  readonly catalog: boolean
  readonly heading: RefObject<HTMLHeadingElement | null>
  readonly onBrowse: () => void
  readonly onHome: () => void
  readonly onAsk: (offer: { readonly id: string; readonly name: string }) => void
}

function ShelfContent({
  request,
  query,
  catalog,
  onAsk,
  comparison,
  instant,
}: Pick<ShelfProps, "query" | "catalog" | "onAsk" | "instant"> & {
  readonly request: ReturnType<typeof useStoreOffers>
  readonly comparison: ReturnType<typeof useComparison>
}) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const indicator = useLoadingIndicator({
    pending: request.isFetching,
    hasData: Boolean(request.data),
  })
  if (request.isError)
    return (
      <ErrorState
        title={t("store:shelf.error")}
        description={errorText(request.error)}
        onRetry={() => {
          void request.refetch()
        }}
        retryPending={request.isFetching}
      />
    )
  if (request.isPending || indicator === "skeleton")
    return (
      <div className={styles.pending} role="status">
        <span className="visually-hidden">{t("store:shelf.loading")}</span>
        {indicator === "none" ? null : <Skeleton shape="block" />}
      </div>
    )
  const offers = request.data.offers
  if (!offers.length)
    return (
      <EmptyState
        title={t("store:shelf.empty")}
        description={query ? t("store:shelf.hint") : undefined}
        icon="empty"
      />
    )
  const shown = catalog ? offers : offers.slice(0, 6)
  return (
    <div className={styles.grid}>
      {shown.map((offer, index) => (
        <OfferTile
          key={offer.offer_id}
          offer={offer}
          entranceIndex={instant ? undefined : Math.min(index, 2)}
          onAsk={onAsk}
          comparison={{
            selected: comparison.offers.some((item) => item.offer_id === offer.offer_id),
            disabled: comparison.offers.length === 2,
            onToggle: () => comparison.toggle(offer),
          }}
        />
      ))}
    </div>
  )
}

export function OfferShelf({
  query,
  catalog,
  heading,
  onBrowse,
  onHome,
  onAsk,
  instant,
}: ShelfProps) {
  const request = useStoreOffers(query)
  const { t } = useTranslation()
  const homeTitle = catalog ? t("store:nav.catalog") : t("store:shelf.title")
  const comparison = useComparison()

  return (
    <section className={styles.section} aria-labelledby="store-shelf">
      {catalog ? (
        <Button className={styles.back} variant="ghost" onClick={onHome}>
          {t("store:nav.home")}
        </Button>
      ) : null}
      <div className={styles.titleRow}>
        <h1 id="store-shelf" tabIndex={-1} ref={heading}>
          {query ? t("store:shelf.results") : homeTitle}
        </h1>
        {!catalog && request.data?.offers.length ? (
          <Button className={styles.browse} variant="ghost" onClick={onBrowse}>
            <span className={styles.browseLabel}>
              {t("store:shelf.all")}
              <ShopGlyph name="chevron-left" />
            </span>
          </Button>
        ) : null}
      </div>
      {query ? (
        <div className={styles.query}>
          <span>{t("store:search.for", { query })}</span>
          <Button variant="ghost" onClick={onBrowse}>
            {t("store:search.clear")}
          </Button>
        </div>
      ) : null}
      <ComparisonDock
        instant={instant}
        offers={comparison.offers}
        onClear={() => {
          comparison.clear()
          heading.current?.focus({ preventScroll: true })
        }}
      />
      <div aria-busy={request.isFetching}>
        <ShelfContent
          instant={instant}
          request={request}
          query={query}
          catalog={catalog}
          onAsk={onAsk}
          comparison={comparison}
        />
      </div>
    </section>
  )
}
