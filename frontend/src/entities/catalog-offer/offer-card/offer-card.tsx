import type { paths } from "@/shared/api"
import { type MessageKey, useFormatters, useTranslation } from "@/shared/i18n"
import { Card, ExternalLink, Icon, NoValue } from "@/shared/ui"
import styles from "./offer-card.module.css"

type TurnResponse =
  paths["/api/v1/consultations/turns"]["post"]["responses"][200]["content"]["application/json"]
type CatalogOffer = NonNullable<TurnResponse["offer"]>

const PURCHASE_KEYS: Readonly<Record<string, MessageKey>> = {
  new: "home:offer.newLicense",
  renewal: "home:offer.renewal",
  expired_renewal: "home:offer.expiredRenewal",
}

export interface OfferCardProps {
  readonly offer: CatalogOffer
}

function OfferFacts({ offer }: OfferCardProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const purchaseKey = offer.purchase_type ? PURCHASE_KEYS[offer.purchase_type] : undefined
  const amount = offer.quantity
  let quantity: string | null = null

  if (amount != null) {
    if (offer.quantity_unit === "node") quantity = t("home:offer.nodes", { count: amount })
    else if (offer.quantity_unit === "user") quantity = t("home:offer.users", { count: amount })
    else quantity = format.integer(amount)
  }

  const fields = [
    { label: t("home:offer.edition"), value: offer.edition },
    { label: t("home:offer.platform"), value: offer.platform },
    { label: t("home:offer.quantity"), value: quantity },
    {
      label: t("home:offer.term"),
      value:
        offer.term_months == null ? null : t("home:offer.months", { count: offer.term_months }),
    },
    { label: t("home:offer.type"), value: purchaseKey ? t(purchaseKey) : offer.purchase_type },
    { label: t("home:offer.vendorCode"), value: offer.vendor_code },
  ].filter(({ value }) => Boolean(value))

  return (
    <dl className={styles.facts}>
      {fields.map(({ label, value }) => (
        <div className={styles.fact} key={label}>
          <dt className={styles.factLabel}>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function OfferCard({ offer }: OfferCardProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const amount = Number(offer.price_rub)
  const knownPrice = offer.price_rub != null && Number.isFinite(amount)
  const snapshot = new Date(offer.snapshot_at)

  return (
    <Card as="article" title={offer.family || offer.name} className={styles.offer}>
      {offer.family && offer.name !== offer.family ? (
        <p className={styles.licenceName} lang="ru">
          {offer.name}
        </p>
      ) : null}
      <div className={styles.summary}>
        <p className={styles.availability}>
          <Icon name={offer.available ? "success" : "alert"} size="sm" />
          {offer.available ? t("home:offer.available") : t("home:offer.unavailable")}
        </p>
        <p className={styles.price}>
          {knownPrice ? format.money(amount, "RUB") : t("home:offer.askPrice")}
        </p>
      </div>
      <OfferFacts offer={offer} />
      <div className={styles.source}>
        <span>{t("home:offer.snapshot")}</span>
        {Number.isNaN(snapshot.getTime()) ? (
          <NoValue />
        ) : (
          <time dateTime={offer.snapshot_at}>{format.date(snapshot)}</time>
        )}
        <ExternalLink className={styles.link} href={offer.url}>
          {t("home:offer.open")}
        </ExternalLink>
      </div>
    </Card>
  )
}
