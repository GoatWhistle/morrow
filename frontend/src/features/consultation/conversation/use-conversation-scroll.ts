import { type UIEvent, useLayoutEffect, useRef } from "react"
import type { ManagerHandoffView } from "../use-manager-handoff"

interface ConversationScrollOptions {
  readonly activeId: string | undefined
  readonly lastCompleted: string | undefined
  readonly error: unknown
  readonly handoff: ManagerHandoffView | null
}

export function useConversationScroll({
  activeId,
  lastCompleted,
  error,
  handoff,
}: ConversationScrollOptions) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const lastSent = useRef<string | null>(null)
  const sendingId = activeId ?? handoff?.outgoing?.message_id
  const threadScrollKey =
    handoff &&
    JSON.stringify([
      handoff.status,
      handoff.messages.at(-1)?.message_id,
      handoff.outgoing?.message_id,
      Boolean(handoff.sendError ?? handoff.threadError),
    ])

  useLayoutEffect(() => {
    const scroll = scrollRef.current
    if (!scroll || (!sendingId && !lastCompleted && !threadScrollKey)) return
    if (sendingId && sendingId !== lastSent.current) {
      follow.current = true
      lastSent.current = sendingId
    }
    if (!follow.current) return
    const latestReply = scroll.querySelector<HTMLElement>("li:last-child [data-reply]")
    if (threadScrollKey || !latestReply || activeId || error) scroll.scrollTop = scroll.scrollHeight
    else
      scroll.scrollTop +=
        latestReply.getBoundingClientRect().top - scroll.getBoundingClientRect().top
  }, [activeId, lastCompleted, error, sendingId, threadScrollKey])

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const scroll = event.currentTarget
    follow.current = Math.ceil(scroll.scrollTop + scroll.clientHeight) >= scroll.scrollHeight
  }

  return { scrollRef, onScroll }
}
