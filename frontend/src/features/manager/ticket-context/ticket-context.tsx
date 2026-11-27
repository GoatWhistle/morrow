import { type MessageKey, useFormatters, useTranslation } from "@/shared/i18n"
import { Card } from "@/shared/ui"
import type { CustomerPurchase, ManagerTicket } from "../manager.queries"
import styles from "./ticket-context.module.css"

const FIELD_LABEL: Readonly<Partial<Record<string, MessageKey>>> = {
  product: "manager:requirements.product",
  family_key: "manager:requirements.family_key",
  quantity: "manager:requirements.quantity",
  quantity_unit: "manager:requirements.quantity_unit",
  term_months: "manager:requirements.term_months",
  purchase_type: "manager:requirements.purchase_type",
  platform: "manager:requirements.platform",
  edition: "manager:requirements.edition",
  feature: "manager:requirements.feature",
  other_constraints: "manager:requirements.other_constraints",
}

interface TicketContextProps {
  readonly context: ManagerTicket["context"]
}

function PurchaseItem({ purchase }: { readonly purchase: CustomerPurchase }) {
  const { t } = useTranslation()
  const format = useFormatters()
  const unit = purchase.quantity_unit
  const quantity =
    unit === "node" || unit === "user"
      ? t(unit === "node" ? "tiles:nodes" : "tiles:users", { count: purchase.quantity })
      : format.integer(purchase.quantity)
  const date = format.date(`${purchase.expires_on}T00:00:00`)
  return (
    <li className={styles.purchase}>
      <p className={styles.product}>{purchase.product}</p>
      <p className={styles.caption}>
        {purchase.edition ? <span>{purchase.edition} · </span> : null}
        {quantity}
      </p>
      <p className={styles.caption}>{t("manager:customer.expires", { date })}</p>
    </li>
  )
}

export function TicketContext({ context }: TicketContextProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const fields = Object.entries(context.requirements)
  const purchases = context.customer_purchases
  return (
    <Card
      as="aside"
      title={t("manager:customer.title")}
      className={styles.context}
      description={t(context.signed_in ? "manager:customer.signedIn" : "manager:customer.guest")}
    >
      <section className={styles.section}>
        <p className={styles.heading}>{t("manager:thread.details")}</p>
        {fields.length > 0 || context.selected_offer_id ? (
          <dl className={styles.details}>
            {fields.map(([name, value]) => {
              const label = FIELD_LABEL[name]
              return (
                <div className={styles.attribute} key={name}>
                  <dt>{label ? t(label) : name}</dt>
                  <dd>{typeof value === "number" ? format.integer(value) : value}</dd>
                </div>
              )
            })}
            {context.selected_offer_id ? (
              <div className={styles.attribute}>
                <dt>{t("manager:thread.offer")}</dt>
                <dd className={styles.sku}>{context.selected_offer_id}</dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className={styles.caption}>{t("manager:customer.noRequirements")}</p>
        )}
      </section>
      {context.signed_in ? (
        <section className={styles.section}>
          <p className={styles.heading}>{t("manager:customer.purchases")}</p>
          {purchases?.length ? (
            <ul className={styles.purchases} aria-label={t("manager:customer.purchases")}>
              {purchases.map((purchase) => (
                <PurchaseItem key={purchase.offer_id} purchase={purchase} />
              ))}
            </ul>
          ) : (
            <p className={styles.caption}>
              {t(purchases ? "manager:customer.noPurchases" : "manager:customer.noPurchaseHistory")}
            </p>
          )}
        </section>
      ) : null}
    </Card>
  )
}
