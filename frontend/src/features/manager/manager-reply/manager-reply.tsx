import { type Ref, useRef, useState } from "react"
import { useTranslation } from "@/shared/i18n"
import { ChatComposer } from "@/shared/ui"
import type { ReplyMessage } from "../manager.queries"

interface ManagerReplyProps {
  readonly pending: boolean
  readonly inputRef: Ref<HTMLTextAreaElement>
  readonly onSend: (reply: ReplyMessage, onSuccess: () => void) => void
}

const MAX_REPLY_LENGTH = 2_000

export function ManagerReply({ pending, inputRef, onSend }: ManagerReplyProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState("")
  const lastAttempt = useRef<ReplyMessage | null>(null)
  const replyText = draft.trim()

  function submit() {
    if (replyText === "" || pending) return
    const previous = lastAttempt.current
    const reply =
      previous?.text === replyText ? previous : { message_id: crypto.randomUUID(), text: replyText }
    lastAttempt.current = reply
    onSend(reply, () => {
      lastAttempt.current = null
      setDraft((current) => (current.trim() === replyText ? "" : current))
    })
  }

  return (
    <ChatComposer
      value={draft}
      label={t("manager:thread.reply")}
      placeholder={t("manager:thread.reply")}
      sendLabel={t("manager:thread.send")}
      maxLength={MAX_REPLY_LENGTH}
      inputRef={inputRef}
      readOnly={false}
      pending={pending}
      onChange={setDraft}
      onSend={submit}
    />
  )
}
