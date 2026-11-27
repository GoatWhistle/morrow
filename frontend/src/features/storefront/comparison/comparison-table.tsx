import { useId } from "react"
import type { StoreOffer } from "@/entities/store-list"
import { useFormatters, useTranslation } from "@/shared/i18n"
import type { Presence } from "@/shared/motion"
import { Button, Dialog, DialogTitle, ExternalLink, Icon, ScrollArea } from "@/shared/ui"
import styles from "./comparison-table.module.css"

type Pair = readonly [StoreOffer, StoreOffer]

export function ComparisonTable({
  offers,
  onClose,
  presence,
  instant,
}: {
  readonly offers: Pair
  readonly onClose: () => void
  readonly presence: Presence
  readonly instant: boolean
}) {
  const { t } = useTranslation()
  const format = useFormatters()
  const title = useId()
  function capacity(offer: StoreOffer) {
    const count = offer.quantity
    if (count === null) return null
    if (offer.quantity_unit === "node") return t("home:offer.nodes", { count })
    if (offer.quantity_unit === "user") return t("home:offer.users", { count })
    return format.integer(count)
  }
  function purchase(offer: StoreOffer) {
    switch (offer.purchase_type) {
      case "new":
        return t("home:offer.newLicense")
      case "renewal":
        return t("home:offer.renewal")
      case "expired_renewal":
        return t("home:offer.expiredRenewal")
      default:
        return offer.purchase_type
    }
  }
  const rows = [
    {
      name: t("compare:price"),
      values: offers.map((o) =>
        o.price_rub === null ? t("compare:request") : format.money(Number(o.price_rub), "RUB"),
      ),
    },
    { name: t("home:offer.edition"), values: offers.map((o) => o.edition) },
    { name: t("home:offer.platform"), values: offers.map((o) => o.platform) },
    { name: t("compare:capacity"), values: offers.map(capacity) },
    {
      name: t("home:offer.term"),
      values: offers.map((o) =>
        o.term_months === null ? null : t("home:offer.months", { count: o.term_months }),
      ),
    },
    { name: t("home:offer.type"), values: offers.map(purchase) },
    {
      name: t("compare:availability"),
      values: offers.map((o) =>
        t(o.available ? "store:offer.available" : "store:offer.unavailable"),
      ),
    },
    { name: t("home:offer.vendorCode"), values: offers.map((o) => o.vendor_code) },
  ].filter((row) => row.values.some((value) => value !== null))
  return (
    <Dialog
      className={styles.dialog}
      labelledBy={title}
      onDismiss={onClose}
      presence={presence}
      instant={instant}
    >
      <div className={styles.header}>
        <DialogTitle id={title}>{t("compare:title")}</DialogTitle>
        <Button variant="ghost" aria-label={t("compare:close")} onClick={onClose}>
          <Icon name="close" />
        </Button>
      </div>
      <ScrollArea className={styles.scroll} role="region" aria-labelledby={title} tabIndex={0}>
        <table className={styles.table} aria-labelledby={title}>
          <thead>
            <tr>
              {offers.map((o, i) => (
                <th scope="col" id={`${title}-${i}`} key={o.offer_id}>
                  <ExternalLink href={o.url}>{o.family || o.name}</ExternalLink>
                  <small>{o.vendor_code || o.offer_id}</small>
                </th>
              ))}
            </tr>
          </thead>
          {rows.map((row, i) => (
            <tbody key={row.name}>
              <tr>
                <th colSpan={2} id={`${title}-row-${i}`}>
                  {row.name}
                </th>
              </tr>
              <tr>
                {row.values.map((value, col) => (
                  <td key={offers[col]?.offer_id} headers={`${title}-${col} ${title}-row-${i}`}>
                    {value ?? t("compare:unknown")}
                  </td>
                ))}
              </tr>
            </tbody>
          ))}
        </table>
      </ScrollArea>
    </Dialog>
  )
}
