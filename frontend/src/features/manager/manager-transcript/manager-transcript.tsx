import { useLayoutEffect, useRef, useState } from "react"
import { type MessageKey, useFormatters, useTranslation } from "@/shared/i18n"
import { useTheme } from "@/shared/theme"
import { Icon, MessageBubble, ScrollArea } from "@/shared/ui"
import type { ManagerTicket } from "../manager.queries"
import { REASON_LABEL } from "../ticket-status/ticket-status"
import styles from "./manager-transcript.module.css"

type Speaker = ManagerTicket["messages"][number]["role"] | "assistant"

const ROLE_LABEL: Record<Speaker, MessageKey> = {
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

interface TranscriptMessageProps {
  readonly speaker: Speaker
  readonly text: string
  readonly created?: string
  readonly entering?: boolean
  readonly continued?: boolean
}

function TranscriptMessage({
  speaker: role,
  text,
  created,
  entering,
  continued,
}: TranscriptMessageProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const { theme } = useTheme()
  return (
    <article
      className={styles.message}
      data-role={role}
      data-enter={entering || undefined}
      data-continued={continued || undefined}
    >
      <p className={styles.byline}>
        {role === "customer" && !continued ? <Icon name="customer" size="sm" /> : null}
        {role === "assistant" ? (
          <img src={`/brand/agent-${theme}.svg`} alt="" width={20} height={20} />
        ) : null}
        <span className={continued ? "visually-hidden" : styles.speaker}>
          {t(ROLE_LABEL[role])}
        </span>
        {created ? (
          <time dateTime={created} title={format.dateTime(created)}>
            {format.time(created)}
          </time>
        ) : null}
      </p>
      {role === "manager" ? (
        <p className={styles.outgoing}>{text}</p>
      ) : (
        <MessageBubble>
          <p className={styles.text}>{text}</p>
        </MessageBubble>
      )}
    </article>
  )
}

export function ManagerTranscript({ ticket }: ManagerTranscriptProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const viewport = useRef<HTMLDivElement>(null)
  const nearTail = useRef(true)
  const [initialMessages] = useState(
    () => new Set(ticket.messages.map(({ message_id }) => message_id)),
  )
  const history = identifyHistory(ticket.context.history)
  const totalMessages = history.length + ticket.messages.length
  useLayoutEffect(() => {
    const element = viewport.current
    if (element && nearTail.current && totalMessages > 0) element.scrollTop = element.scrollHeight
  }, [totalMessages])
  const started = ticket.summary.created_at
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
          <TranscriptMessage
            key={key}
            speaker={role === "assistant" ? "assistant" : "customer"}
            text={text}
          />
        ))}
        {history.length === 0 ? (
          <TranscriptMessage speaker="customer" text={ticket.summary.request} />
        ) : null}
        <div className={styles.transfer}>
          <p className={styles.transferLabel}>
            {t("manager:thread.transferred")}
            <time dateTime={started} title={format.dateTime(started)}>
              {format.time(started)}
            </time>
          </p>
          <p>{t(REASON_LABEL[ticket.summary.reason])}</p>
        </div>
        {ticket.messages.map((message, index) => (
          <TranscriptMessage
            key={message.message_id}
            speaker={message.role}
            text={message.text}
            created={message.created_at}
            entering={!initialMessages.has(message.message_id)}
            continued={ticket.messages[index - 1]?.role === message.role}
          />
        ))}
      </div>
    </ScrollArea>
  )
}
