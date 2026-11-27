import { useRef } from "react"
import type { StoreOffer } from "@/entities/store-list"
import { useFormatters, useTranslation } from "@/shared/i18n"
import { Button, Card, Icon } from "@/shared/ui"
import { OfferArt } from "./offer-art"
import styles from "./offer-tile.module.css"

interface OfferTileProps {
  readonly entranceIndex?: number | undefined
  readonly offer: StoreOffer
  readonly onAsk: (offer: { readonly id: string; readonly name: string }) => void
  readonly comparison: {
    readonly selected: boolean
    readonly disabled: boolean
    readonly onToggle: () => void
  }
}

function LicenceFacts({ offer }: { readonly offer: StoreOffer }) {
  const { t } = useTranslation()
  const attributes: string[] = []
  if (offer.edition && !offer.family.toLowerCase().includes(offer.edition.toLowerCase()))
    attributes.push(offer.edition.charAt(0).toUpperCase() + offer.edition.slice(1))
  if (offer.platform) attributes.push(offer.platform)
  const terms: string[] = []
  if (offer.term_months) {
    terms.push(
      offer.term_months % 12 === 0
        ? t("tiles:years", { count: offer.term_months / 12 })
        : t("home:offer.months", { count: offer.term_months }),
    )
  }
  if (offer.quantity && (offer.quantity_unit === "node" || offer.quantity_unit === "user"))
    terms.push(
      t(offer.quantity_unit === "node" ? "tiles:nodes" : "tiles:users", { count: offer.quantity }),
    )
  if (offer.purchase_type === "renewal") attributes.push(t("home:offer.renewal"))
  if (offer.purchase_type === "expired_renewal") attributes.push(t("home:offer.expiredRenewal"))
  if (attributes.length + terms.length === 0)
    attributes.push(offer.vendor_code || t("tiles:reference", { id: offer.offer_id }))
  return (
    <span className={styles.facts}>
      {[attributes, terms]
        .filter((line) => line.length)
        .map((line) => (
          <span className={styles.factLine} key={line.join("|")}>
            {line.map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </span>
        ))}
    </span>
  )
}

export function OfferTile({ offer, comparison, onAsk, entranceIndex }: OfferTileProps) {
  const initialIndex = useRef(entranceIndex)
  const { t } = useTranslation()
  const format = useFormatters()
  const price = offer.price_rub === null ? null : Number(offer.price_rub)
  const knownPrice = price !== null && Number.isFinite(price)
  const compareLabel = t(comparison.selected ? "tiles:remove" : "tiles:add", { name: offer.name })
  return (
    <Card
      as="article"
      motionIndex={initialIndex.current}
      className={styles.tile}
      data-compared={comparison.selected || undefined}
      title={
        <a
          className={styles.titleLink}
          href={offer.url}
          aria-label={offer.name}
          title={offer.name}
          target="_blank"
          rel="noreferrer"
        >
          {offer.family || offer.name} <Icon name="external" size="sm" />
        </a>
      }
      description={<LicenceFacts offer={offer} />}
    >
      <OfferArt offer={offer} />
      <div className={styles.buy}>
        <div className={styles.amount}>
          <strong className={styles.price}>
            {knownPrice ? format.money(price, "RUB") : t("tiles:onRequest")}
          </strong>
          <span className={styles.stock} data-available={offer.available}>
            {t(offer.available ? "store:offer.available" : "store:offer.unavailable")}
          </span>
        </div>
        <Button
          className={styles.ask}
          variant="ghost"
          aria-label={t("store:offer.ask")}
          onClick={() => onAsk({ id: offer.offer_id, name: offer.name })}
          icon="chat"
        >
          {t("tiles:ask")}
        </Button>
      </div>
      <Button
        className={styles.compare}
        aria-label={compareLabel}
        title={compareLabel}
        aria-pressed={comparison.selected}
        disabled={comparison.disabled && !comparison.selected}
        variant="ghost"
        onClick={comparison.onToggle}
      >
        <span className={styles.compareGlyph} data-store-motion="" aria-hidden="true">
          <Icon name="compare" size="sm" />
          <Icon name="success" size="sm" />
        </span>
      </Button>
    </Card>
  )
}
