import { useErrorText, useTranslation } from "@/shared/i18n"
import { Button, MessageBubble } from "@/shared/ui"
import styles from "./failed-reply.module.css"

interface FailedReplyProps {
  readonly error: unknown
  readonly onRetry: () => void
  readonly onEdit?: (() => void) | undefined
}

export function FailedReply({ error, onRetry, onEdit }: FailedReplyProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  return (
    <div className={styles.reply}>
      <MessageBubble>
        <p role="alert">{errorText(error)}</p>
      </MessageBubble>
      <div className={styles.actions}>
        <Button
          className={styles.retry}
          variant="ghost"
          size="compact"
          icon="retry"
          onClick={onRetry}
        >
          {t("common:action.retry")}
        </Button>
        {onEdit && (
          <Button variant="ghost" size="compact" onClick={onEdit}>
            {t("home:chat.editMessage")}
          </Button>
        )}
      </div>
    </div>
  )
}
