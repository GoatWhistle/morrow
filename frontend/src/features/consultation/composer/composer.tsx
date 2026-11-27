import { type FormEvent, type Ref, useId } from "react"
import { useTranslation } from "@/shared/i18n"
import { Button, Icon } from "@/shared/ui"
import type { EntryPath } from "../conversation-start/conversation-start"
import { MESSAGE_LIMIT } from "../use-consultation"
import styles from "./composer.module.css"

export interface ComposerProps {
  readonly draft: string
  readonly onChange: (value: string) => void
  readonly onSend: () => void
  readonly readOnly: boolean
  readonly pending: boolean
  readonly path: EntryPath | null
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
  path,
  inputRef,
}: ComposerProps) {
  const { t } = useTranslation()
  const id = useId()
  const disabled = readOnly || draft.trim() === ""

  const placeholder = answering
    ? t("home:chat.answerPlaceholder")
    : path === "product"
      ? t("home:chat.productPlaceholder")
      : path === "need"
        ? t("home:chat.needPlaceholder")
        : t("home:chat.placeholder")

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!disabled) onSend()
  }

  return (
    <footer className={styles.footer}>
      <form className={styles.form} onSubmit={onSubmit}>
        <label className="visually-hidden" htmlFor={id}>
          {t("home:chat.message")}
        </label>
        <textarea
          id={id}
          ref={inputRef}
          className={styles.input}
          value={draft}
          readOnly={readOnly}
          rows={1}
          maxLength={MESSAGE_LIMIT}
          onChange={(event) => onChange(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            if (!disabled) onSend()
          }}
          placeholder={placeholder}
        />
        <Button
          className={styles.send}
          type="submit"
          aria-label={t("home:chat.send")}
          title={t("home:chat.send")}
          pending={pending}
          disabled={disabled}
        >
          <Icon name="up" />
        </Button>
      </form>
    </footer>
  )
}
