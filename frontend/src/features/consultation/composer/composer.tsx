import type { Ref } from "react"
import { useTranslation } from "@/shared/i18n"
import { ChatComposer } from "@/shared/ui"
import type { EntryPath } from "../conversation-start/conversation-start"
import { MESSAGE_LIMIT } from "../use-consultation"

export interface ComposerProps {
  readonly draftVersion: number
  readonly draft: string
  readonly onChange: (value: string) => void
  readonly onSend: () => void
  readonly readOnly: boolean
  readonly pending: boolean
  readonly path: EntryPath | null
  readonly answering: boolean
  readonly manager?: boolean
  readonly inputRef: Ref<HTMLTextAreaElement>
}

export function Composer({
  draftVersion,
  draft,
  onChange,
  onSend,
  readOnly,
  pending,
  answering,
  path,
  manager = false,
  inputRef,
}: ComposerProps) {
  const { t } = useTranslation()
  const defaultPlaceholder = answering
    ? t("home:chat.answerPlaceholder")
    : path === "product"
      ? t("home:chat.productPlaceholder")
      : path === "need"
        ? t("home:chat.needPlaceholder")
        : t("home:chat.placeholder")

  return (
    <ChatComposer
      draftVersion={draftVersion}
      value={draft}
      label={t("home:chat.message")}
      placeholder={manager ? t("home:handoff.placeholder") : defaultPlaceholder}
      sendLabel={t("home:chat.send")}
      maxLength={MESSAGE_LIMIT}
      inputRef={inputRef}
      readOnly={readOnly}
      pending={pending}
      onChange={onChange}
      onSend={onSend}
    />
  )
}
