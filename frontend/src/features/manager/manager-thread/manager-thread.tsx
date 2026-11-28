import { useRef } from "react"
import { useMediaQuery } from "@/shared/hooks"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { Button, Card, ErrorState, ScrollArea, Skeleton } from "@/shared/ui"
import {
  type ManagerSession,
  type ManagerTicket,
  type ReplyMessage,
  useManagerTicket,
  useManagerTicketAction,
} from "../manager.queries"
import { ManagerReply } from "../manager-reply/manager-reply"
import { ManagerTranscript } from "../manager-transcript/manager-transcript"
import { TicketContext } from "../ticket-context/ticket-context"
import { TicketPriority } from "../ticket-priority/ticket-priority"
import { TicketStatus } from "../ticket-status/ticket-status"
import { CustomerDetailsButton } from "./customer-details-button"
import styles from "./manager-thread.module.css"

interface ThreadBodyProps {
  readonly session: ManagerSession
  readonly ticket: ManagerTicket
  readonly now: number
}

function ThreadBody({ session, ticket, now }: ThreadBodyProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const action = useManagerTicketAction(session, ticket.summary.session_id)
  const replyInput = useRef<HTMLTextAreaElement>(null)
  const { status, request } = ticket.summary
  const wide = useMediaQuery("(min-width: 75rem)")

  function connect() {
    action.mutate(
      { type: "join" },
      { onSuccess: () => requestAnimationFrame(() => replyInput.current?.focus()) },
    )
  }

  function send(reply: ReplyMessage, onSuccess: () => void) {
    action.mutate({ type: "reply", body: reply }, { onSuccess })
  }

  return (
    <div className={styles.workspace}>
      <Card
        as="article"
        plain
        className={styles.thread}
        title={
          <span className={styles.subject} title={request}>
            {request}
          </span>
        }
        description={
          <span className={styles.meta}>
            <TicketStatus status={status} />
            <TicketPriority createdAt={ticket.summary.created_at} now={now} />
          </span>
        }
        actions={
          <>
            {!wide ? <CustomerDetailsButton context={ticket.context} /> : null}
            {status === "active" ? (
              <Button
                className={styles.tool}
                icon="success"
                size="compact"
                variant="secondary"
                title={t("manager:thread.close")}
                aria-label={t("manager:thread.close")}
                disabled={action.isPending}
                pending={action.isPending && action.variables?.type === "close"}
                onClick={() => action.mutate({ type: "close" })}
              >
                <span className={styles.toolText}>{t("manager:thread.close")}</span>
              </Button>
            ) : null}
          </>
        }
      >
        <ManagerTranscript ticket={ticket} />
        {action.error ? (
          <p className={styles.error} role="alert">
            {t("manager:thread.actionError")}. {errorText(action.error)}
          </p>
        ) : null}
        {status === "active" ? (
          <ManagerReply pending={action.isPending} onSend={send} inputRef={replyInput} />
        ) : null}
        {status === "waiting" ? (
          <footer className={styles.join}>
            <Button icon="chat" pending={action.isPending} onClick={connect}>
              {t("manager:thread.join")}
            </Button>
          </footer>
        ) : null}
      </Card>
      {wide ? (
        <ScrollArea className={styles.context}>
          <TicketContext context={ticket.context} />
        </ScrollArea>
      ) : null}
    </div>
  )
}

interface ManagerThreadProps {
  readonly session: ManagerSession
  readonly id: string
  readonly now: number
}

export function ManagerThread({ session, id, now }: ManagerThreadProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const query = useManagerTicket(session, id)
  return (
    <>
      {query.isPending ? (
        <Card as="div" role="status" aria-label={t("common:state.loading")}>
          <Skeleton lines={4} />
        </Card>
      ) : null}
      {query.error ? (
        <ErrorState
          title={t("manager:thread.loadError")}
          description={errorText(query.error)}
          onRetry={() => void query.refetch()}
          retryPending={query.isFetching}
        />
      ) : null}
      {query.data ? <ThreadBody session={session} ticket={query.data} now={now} /> : null}
    </>
  )
}
