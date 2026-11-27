import type { ReactNode } from "react"
import { useTranslation } from "@/shared/i18n"
import { Icon, MessageBubble } from "@/shared/ui"
import { FailedReply } from "../failed-reply/failed-reply"
import type { ManagerHandoffView } from "../use-manager-handoff"
import styles from "./manager-thread.module.css"

interface ManagerThreadProps {
  readonly handoff: ManagerHandoffView
  readonly renderCustomer: (id: string, text: string) => ReactNode
}

export function ManagerThread({ handoff, renderCustomer }: ManagerThreadProps) {
  const { t } = useTranslation()
  const { status, messages, outgoing, threadError, sendError } = handoff

  return (
    <>
      <li className={styles.status}>
        <Icon name="chat" size="sm" />
        <span>{t(`home:handoff.${status ?? "loading"}`)}</span>
      </li>
      {messages.map((message) => (
        <li key={message.message_id} className={styles.entry}>
          {message.role === "manager" ? (
            <MessageBubble>
              <p className={styles.author}>{t("home:handoff.manager")}</p>
              <p className={styles.text}>{message.text}</p>
            </MessageBubble>
          ) : (
            renderCustomer(message.message_id, message.text)
          )}
        </li>
      ))}
      {outgoing ? (
        <li key={outgoing.message_id} className={styles.entry}>
          {renderCustomer(outgoing.message_id, outgoing.text)}
          {sendError ? (
            status === "closed" ? (
              <p className={styles.notice} role="alert">
                {t("home:handoff.closedBeforeSend")}
              </p>
            ) : (
              <FailedReply error={sendError} onRetry={handoff.retryMessage} />
            )
          ) : (
            <p className={styles.notice}>{t("home:handoff.sending")}</p>
          )}
        </li>
      ) : null}
      {threadError ? (
        <li>
          <FailedReply error={threadError} onRetry={handoff.refresh} />
        </li>
      ) : null}
    </>
  )
}
