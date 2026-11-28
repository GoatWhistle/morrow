import type { UseQueryResult } from "@tanstack/react-query"
import { useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import { Button, Card, EmptyState, ErrorState, Icon, ScrollArea, Skeleton } from "@/shared/ui"
import type { TicketSummary } from "../manager.queries"
import { TicketPriority } from "../ticket-priority/ticket-priority"
import { REASON_LABEL, TicketStatus } from "../ticket-status/ticket-status"
import styles from "./manager-queue.module.css"

interface ManagerQueueProps {
  readonly queue: UseQueryResult<TicketSummary[]>
  readonly chosen: string | null
  readonly now: number
  readonly onSelect: (id: string) => void
  readonly onSignOut?: (() => void) | undefined
}

interface TicketRowProps extends Pick<ManagerQueueProps, "chosen" | "now" | "onSelect"> {
  readonly ticket: TicketSummary
}

function TicketRow({ ticket, chosen, now, onSelect }: TicketRowProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const reference = ticket.session_id.slice(0, 8).toUpperCase()
  const created = new Date(ticket.created_at)
  const request = ticket.request.trim() || t(REASON_LABEL[ticket.reason])
  return (
    <li>
      <Button
        id={`ticket-${ticket.session_id}`}
        className={styles.item}
        variant="ghost"
        aria-pressed={chosen === ticket.session_id}
        onClick={() => onSelect(ticket.session_id)}
      >
        <span className={styles.row}>
          <span className={styles.glyph}>
            <Icon name="conversation" size="md" />
          </span>
          <span className={styles.request} title={request}>
            {request}
          </span>
          <time
            className={styles.time}
            dateTime={ticket.created_at}
            title={format.dateTime(created)}
          >
            {created.toDateString() === new Date(now).toDateString()
              ? format.time(created)
              : format.shortDate(created)}
          </time>
          <span className={styles.byline}>
            <span
              className={styles.reference}
              title={t("manager:queue.reference", { id: ticket.session_id })}
            >
              {t("manager:queue.referenceShort", { id: reference })}
            </span>
            <TicketPriority createdAt={ticket.created_at} now={now} />
          </span>
        </span>
      </Button>
    </li>
  )
}

const QUEUE_ORDER = ["waiting", "active", "closed"] as const

export function ManagerQueue({ queue, chosen, now, onSelect, onSignOut }: ManagerQueueProps) {
  const { t } = useTranslation()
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
      <ScrollArea className={styles.scroll}>
        {queue.isPending ? (
          <div className={styles.state} role="status" aria-label={t("common:state.loading")}>
            <Skeleton lines={3} />
          </div>
        ) : null}
        {queue.error ? (
          <ErrorState
            title={t("manager:queue.loadError")}
            description={errorText(queue.error)}
            onRetry={() => void queue.refetch()}
            retryPending={queue.isFetching}
          />
        ) : null}
        {queue.data && tickets.length === 0 ? (
          <EmptyState
            className={styles.vacant}
            title={t("manager:queue.empty")}
            description={t("manager:queue.emptyDetail")}
            icon="empty"
          />
        ) : null}
        {QUEUE_ORDER.map((status) => {
          const group = tickets.filter((ticket) => ticket.status === status)
          if (!group.length) return null
          const label = t(`manager:queue.${status}`)
          return (
            <div className={styles.group} key={status}>
              <span className={styles.groupTitle} aria-hidden="true">
                <TicketStatus status={status} group />
              </span>
              <ul aria-label={label} className={styles.list}>
                {group.map((ticket) => (
                  <TicketRow
                    key={ticket.session_id}
                    ticket={ticket}
                    chosen={chosen}
                    now={now}
                    onSelect={onSelect}
                  />
                ))}
              </ul>
            </div>
          )
        })}
      </ScrollArea>
    </Card>
  )
}
