import { useEffect, useRef } from "react"
import { type MessageKey, useFormatters, useTranslation } from "@/shared/i18n"
import { MessageBubble, ScrollArea } from "@/shared/ui"
import type { ManagerTicket } from "../manager.queries"
import styles from "./manager-transcript.module.css"

type LiveMessage = ManagerTicket["messages"][number]

const ROLE_LABEL: Record<LiveMessage["role"] | "assistant", MessageKey> = {
  assistant: "manager:people.assistant",
  customer: "manager:people.customer",
  manager: "manager:people.manager",
}

const NEAR_TAIL_PX = 48

interface ManagerTranscriptProps {
  readonly ticket: ManagerTicket
}

function identifyHistory(history: ManagerTicket["context"]["history"]) {
  const uses = new Map<string, number>()
  return history
    .filter(({ text }) => text.trim() !== "")
    .map((entry) => {
      const signature = JSON.stringify([entry.role, entry.text, entry.offer_id])
      const occurrence = (uses.get(signature) ?? 0) + 1
      uses.set(signature, occurrence)
      return { ...entry, key: `history-${signature}-${occurrence}` }
    })
}

export function ManagerTranscript({ ticket }: ManagerTranscriptProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const viewport = useRef<HTMLDivElement>(null)
  const nearTail = useRef(true)
  const history = identifyHistory(ticket.context.history)
  const totalMessages = history.length + ticket.messages.length
  useEffect(() => {
    const element = viewport.current
    if (totalMessages && element && nearTail.current) element.scrollTop = element.scrollHeight
  }, [totalMessages])

  return (
    <ScrollArea
      className={styles.transcript}
      ref={viewport}
      role="region"
      aria-label={t("manager:thread.transcript")}
      tabIndex={0}
      onScroll={({ currentTarget: { scrollTop, scrollHeight, clientHeight } }) => {
        nearTail.current = scrollHeight - scrollTop - clientHeight <= NEAR_TAIL_PX
      }}
    >
      <div role="log" aria-label={t("manager:thread.transcript")} className={styles.log}>
        {history.map(({ key, role, text }) => (
          <article className={styles.message} key={key} data-role={role}>
            <p className={styles.from}>
              {t(role === "assistant" ? ROLE_LABEL.assistant : ROLE_LABEL.customer)}
            </p>
            <MessageBubble>
              <p className={styles.text}>{text}</p>
            </MessageBubble>
          </article>
        ))}
        {history.length === 0 ? (
          <article className={styles.message}>
            <p className={styles.from}>{t(ROLE_LABEL.customer)}</p>
            <MessageBubble>
              <p className={styles.text}>{ticket.summary.request}</p>
            </MessageBubble>
          </article>
        ) : null}
        {ticket.messages.map((message) => (
          <article className={styles.message} key={message.message_id} data-role={message.role}>
            <p className={styles.from}>
              <span>{t(ROLE_LABEL[message.role])}</span>
              <time dateTime={message.created_at}>{format.time(message.created_at)}</time>
            </p>
            {message.role === "manager" ? (
              <p className={styles.outgoing}>{message.text}</p>
            ) : (
              <MessageBubble>
                <p className={styles.text}>{message.text}</p>
              </MessageBubble>
            )}
          </article>
        ))}
      </div>
    </ScrollArea>
  )
}
