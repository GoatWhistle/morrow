import { useState } from "react"
import type { StoreOffer } from "@/entities/store-list"
import { useTranslation } from "@/shared/i18n"
import { useLatched, usePresence } from "@/shared/motion"
import { Button, Card, Icon } from "@/shared/ui"
import styles from "./comparison-dock.module.css"
import { ComparisonTable } from "./comparison-table"

interface ComparisonDockProps {
  readonly instant: boolean
  readonly offers: readonly StoreOffer[]
  readonly onClear: () => void
}

export function ComparisonDock({ offers, onClear, instant }: ComparisonDockProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const selected = offers.length > 0
  const dock = usePresence(selected, "--dur-exit", instant)
  const [first, second] = useLatched(offers, selected)
  const table = usePresence(open && offers.length === 2, "--dur-exit", instant)
  if (!dock.mounted || !first) return null
  return (
    <Card
      as="div"
      className={styles.dock}
      data-store-motion=""
      data-state={dock.state}
      inert={!selected}
      onTransitionEnd={dock.onTransitionEnd}
    >
      <div className={styles.selected} role="status">
        <Icon name="compare" size="sm" />
        <span key={Number(Boolean(second))} className={styles.selectionText} data-store-motion="">
          {t(second ? "compare:ready" : "compare:chooseSecond")}
        </span>
      </div>
      {second ? (
        <Button size="compact" onClick={() => setOpen(true)}>
          {t("compare:open")}
        </Button>
      ) : null}
      <Button
        variant="ghost"
        className={styles.clear}
        aria-label={t("compare:clear")}
        title={t("compare:clear")}
        onClick={onClear}
      >
        <Icon name="close" size="sm" />
      </Button>
      {table.mounted && second ? (
        <ComparisonTable
          offers={[first, second]}
          onClose={() => setOpen(false)}
          presence={table}
          instant={instant}
        />
      ) : null}
    </Card>
  )
}
