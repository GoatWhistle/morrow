import type { UseQueryResult } from "@tanstack/react-query"
import { useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import { Button, Card, EmptyState, ErrorState, ScrollArea, Skeleton } from "@/shared/ui"
import type { TicketSummary } from "../manager.queries"
import { TicketPriority } from "../ticket-priority/ticket-priority"
import { TicketStatus } from "../ticket-status/ticket-status"
import styles from "./manager-queue.module.css"

interface ManagerQueueProps {
  readonly queue: UseQueryResult<TicketSummary[]>
  readonly chosen: string | null
  readonly now: number
  readonly onSelect: (id: string, button: HTMLButtonElement) => void
  readonly onSignOut?: (() => void) | undefined
}

export function ManagerQueue({ queue, chosen, now, onSelect, onSignOut }: ManagerQueueProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const errorText = useErrorText()
  const tickets = queue.data ?? []
  return (
    <Card
      plain
      className={styles.queue}
      title={
        <span className={styles.title}>
          {t("manager:queue.title")}
          {queue.data ? (
            <span className={styles.count} aria-hidden="true">
              {t("manager:queue.count", { count: tickets.length })}
            </span>
          ) : null}
        </span>
      }
      actions={
        onSignOut ? (
          <Button variant="ghost" onClick={onSignOut}>
            {t("manager:access.signOut")}
          </Button>
        ) : undefined
      }
    >
      {queue.isPending ? (
        <div className={styles.state} role="status" aria-label={t("common:state.loading")}>
          <Skeleton lines={3} />
        </div>
      ) : null}
      {queue.error ? (
        <div className={styles.state}>
          <ErrorState
            title={t("manager:queue.loadError")}
            description={errorText(queue.error)}
            onRetry={() => void queue.refetch()}
            retryPending={queue.isFetching}
          />
        </div>
      ) : null}
      {queue.data && tickets.length === 0 ? (
        <EmptyState
          title={t("manager:queue.empty")}
          description={t("manager:queue.emptyDetail")}
          icon="empty"
        />
      ) : null}
      {tickets.length > 0 ? (
        <ScrollArea className={styles.scroll}>
          <ul className={styles.list}>
            {tickets.map((ticket) => (
              <li key={ticket.session_id}>
                <Button
                  className={styles.item}
                  variant="ghost"
                  aria-pressed={chosen === ticket.session_id}
                  onClick={(event) => onSelect(ticket.session_id, event.currentTarget)}
                >
                  <span className={styles.request}>{ticket.request}</span>
                  <span className={styles.meta}>
                    <TicketStatus status={ticket.status} />
                    <time dateTime={ticket.created_at}>{format.dateTime(ticket.created_at)}</time>
                  </span>
                  <TicketPriority createdAt={ticket.created_at} now={now} />
                </Button>
              </li>
            ))}
          </ul>
        </ScrollArea>
      ) : null}
    </Card>
  )
}
