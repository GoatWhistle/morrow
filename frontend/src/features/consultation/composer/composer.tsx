import { type FormEvent, type Ref, useId } from "react"
import { useTranslation } from "@/shared/i18n"
import { Button, Icon } from "@/shared/ui"
import { MESSAGE_LIMIT } from "../use-consultation"
import styles from "./composer.module.css"

export interface ComposerProps {
  readonly draft: string
  readonly onChange: (value: string) => void
  readonly onSend: () => void
  readonly readOnly: boolean
  readonly pending: boolean
  readonly answering: boolean
  readonly inputRef: Ref<HTMLTextAreaElement>
}

export function Composer({
  draft,
  onChange,
  onSend,
  readOnly,
  pending,
  answering,
  inputRef,
}: ComposerProps) {
  const { t } = useTranslation()
  const id = useId()

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!readOnly) onSend()
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <label className={styles.label} htmlFor={id}>
        {t("home:chat.message")}
      </label>
      <div className={styles.field}>
        <Icon name="chat" className={styles.icon} />
        <textarea
          id={id}
          ref={inputRef}
          className={styles.input}
          value={draft}
          readOnly={readOnly}
          rows={2}
          maxLength={MESSAGE_LIMIT}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={t(answering ? "home:chat.answerPlaceholder" : "home:chat.placeholder")}
        />
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          icon="send"
          pending={pending}
          disabled={!pending && (readOnly || draft.trim() === "")}
        >
          {t("home:chat.send")}
        </Button>
      </div>
    </form>
  )
}
