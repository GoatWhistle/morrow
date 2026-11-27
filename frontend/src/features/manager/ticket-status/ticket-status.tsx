import { type MessageKey, useTranslation } from "@/shared/i18n"
import { Icon, type IconName } from "@/shared/ui"
import type { TicketSummary } from "../manager.queries"
import styles from "./ticket-status.module.css"

const LABEL: Record<TicketSummary["status"], MessageKey> = {
  waiting: "manager:status.waiting",
  active: "manager:status.active",
  closed: "manager:status.closed",
}

const ICON: Record<TicketSummary["status"], IconName> = {
  waiting: "empty",
  active: "chat",
  closed: "success",
}

export const REASON_LABEL: Record<TicketSummary["reason"], MessageKey> = {
  unclear_request: "manager:reason.unclear_request",
  insufficient_knowledge: "manager:reason.insufficient_knowledge",
}

interface TicketStatusProps {
  readonly status: TicketSummary["status"]
}

export function TicketStatus({ status }: TicketStatusProps) {
  const { t } = useTranslation()
  return (
    <span className={styles.status} data-status={status}>
      <Icon name={ICON[status]} size="sm" />
      {t(LABEL[status])}
    </span>
  )
}
