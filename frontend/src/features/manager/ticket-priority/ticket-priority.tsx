import { useTranslation } from "@/shared/i18n"
import { Icon } from "@/shared/ui"
import styles from "./ticket-priority.module.css"

interface TicketPriorityProps {
  readonly createdAt: string
  readonly now: number
}

const MINUTE_MS = 60_000

export function TicketPriority({ createdAt, now }: TicketPriorityProps) {
  const { t } = useTranslation()
  const age = (now - Date.parse(createdAt)) / MINUTE_MS
  const level = age >= 60 ? "high" : age >= 15 ? "medium" : "low"
  return (
    <span className={styles.priority} data-priority={level}>
      <Icon name="priority" size="sm" />
      {t(`manager:priority.${level}`)}
    </span>
  )
}
