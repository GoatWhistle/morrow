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
  waiting: "waiting",
  active: "operator",
  closed: "success",
}

export const REASON_LABEL: Record<TicketSummary["reason"], MessageKey> = {
  unclear_request: "manager:reason.unclear_request",
  insufficient_knowledge: "manager:reason.insufficient_knowledge",
}

interface TicketStatusProps {
  readonly status: TicketSummary["status"]
  readonly group?: boolean
}

export function TicketStatus({ status, group }: TicketStatusProps) {
  const { t } = useTranslation()
  return (
    <span key={status} className={styles.status} data-status={status}>
      <Icon name={ICON[status]} size="sm" />
      {t(group ? `manager:queue.${status}` : LABEL[status])}
    </span>
  )
}
