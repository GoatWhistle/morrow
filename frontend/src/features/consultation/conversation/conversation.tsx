import { type AnimationEvent, useLayoutEffect, useRef, useState } from "react"
import { OfferCard } from "@/entities/catalog-offer"
import { type Locale, useTranslation } from "@/shared/i18n"
import { prefersReducedMotion } from "@/shared/motion"
import { Button, ExternalLink, MessageBubble, ScrollArea } from "@/shared/ui"
import { AgentMessage } from "../agent-message/agent-message"
import type { TurnRequest, TurnResponse } from "../consultation.queries"
import { FailedReply } from "../failed-reply/failed-reply"
import type { CompletedTurn } from "../use-consultation"
import styles from "./conversation.module.css"

interface ReplyProps {
  readonly response: TurnResponse
  readonly request: TurnRequest
  readonly revealedMessages: Set<string>
  readonly inlineOffer: boolean
  readonly openQuestion: boolean
  readonly onAnswer: (answer: string) => void
  readonly onCustomAnswer: () => void
}

function contentLocale(text: string, locale: Locale): Locale {
  return /\p{Script=Cyrillic}/u.test(text) ? "ru" : locale
}

function useMessageEntrance(revealed: Set<string>, id: string) {
  const [entering, setEntering] = useState(() => !revealed.has(id) && !prefersReducedMotion())
  useLayoutEffect(() => {
    revealed.add(id)
  }, [revealed, id])
  return {
    "data-enter": entering || undefined,
    onAnimationEnd: (event: AnimationEvent) => {
      if (event.target === event.currentTarget) setEntering(false)
    },
  }
}

function UserMessage({
  request,
  revealedMessages,
}: Pick<ReplyProps, "request" | "revealedMessages">) {
  const { t } = useTranslation()
  const entrance = useMessageEntrance(revealedMessages, request.turn_id)
  return (
    <div className={styles.userMessage} {...entrance}>
      <span className="visually-hidden">{t("home:chat.you")}</span>
      <p lang={request.locale}>{request.message}</p>
    </div>
  )
}

interface ClaimListProps {
  readonly claims: TurnResponse["claims"]
  readonly locale: Locale
}

function ClaimList({ claims, locale }: ClaimListProps) {
  const distinct = new Map(claims.map((claim) => [JSON.stringify(claim), claim]))
  return [...distinct].map(([key, claim]) => (
    <div className={styles.claim} key={key}>
      <p lang={contentLocale(claim.text, locale)}>{claim.text}</p>
      {claim.sources.map((source) => (
        <ExternalLink className={styles.source} key={source.url} href={source.url}>
          <span lang={contentLocale(source.title, locale)}>{source.title}</span>
        </ExternalLink>
      ))}
    </div>
  ))
}

function Reply({
  request,
  response,
  revealedMessages,
  inlineOffer,
  openQuestion,
  onAnswer,
  onCustomAnswer,
}: ReplyProps) {
  const { t } = useTranslation()
  const entrance = useMessageEntrance(revealedMessages, `${request.turn_id}:reply`)
  return (
    <div className={styles.answer} lang={request.locale} {...entrance}>
      <span className="visually-hidden">{t("home:chat.assistant")}</span>
      {response.message || response.claims.length > 0 ? (
        <MessageBubble>
          {response.message ? <p className={styles.prose}>{response.message}</p> : null}
          <ClaimList claims={response.claims} locale={request.locale} />
        </MessageBubble>
      ) : null}
      {inlineOffer && response.offer ? <OfferCard offer={response.offer} /> : null}
      {openQuestion && response.question ? (
        <fieldset className={styles.choices} aria-label={t("home:chat.answerChoices")}>
          {response.question.options.map((option) => (
            <Button
              className={styles.choice}
              key={option}
              variant="secondary"
              onClick={() => onAnswer(option)}
            >
              {option}
            </Button>
          ))}
          <Button className={styles.choice} variant="ghost" onClick={onCustomAnswer}>
            {t("home:chat.customAnswer")}
          </Button>
        </fieldset>
      ) : null}
    </div>
  )
}

function Thinking() {
  const { t } = useTranslation()
  return (
    <div className={styles.pending} role="status">
      <span className={styles.dots} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {t("home:chat.pending")}
    </div>
  )
}

export interface ConversationProps {
  readonly revealedMessages: Set<string>
  readonly turns: readonly CompletedTurn[]
  readonly active: TurnRequest | null
  readonly error: unknown
  readonly pending: boolean
  readonly onRetry: () => void
  readonly onEditFailed?: (() => void) | undefined
  readonly onAnswer: (answer: string) => void
  readonly onCustomAnswer: () => void
}

export function Conversation({
  revealedMessages,
  turns,
  active,
  error,
  pending,
  onRetry,
  onEditFailed,
  onAnswer,
  onCustomAnswer,
}: ConversationProps) {
  const { t } = useTranslation()
  const scrollRef = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const lastSent = useRef<string | null>(null)
  const lastCompleted = turns.at(-1)?.request.turn_id
  const activeId = active?.turn_id
  const entries = active ? [...turns, { request: active, response: null }] : turns

  useLayoutEffect(() => {
    const scroll = scrollRef.current
    if (!scroll || (!activeId && !lastCompleted)) return
    if (activeId && activeId !== lastSent.current) {
      follow.current = true
      lastSent.current = activeId
    }
    if (!follow.current) return
    const latestReply = scroll.querySelector<HTMLElement>("li:last-child [data-reply]")
    if (!latestReply || activeId || error) scroll.scrollTop = scroll.scrollHeight
    else
      scroll.scrollTop +=
        latestReply.getBoundingClientRect().top - scroll.getBoundingClientRect().top
  }, [activeId, lastCompleted, error])

  const waiting = pending ? (
    <Thinking />
  ) : error ? (
    <FailedReply error={error} onRetry={onRetry} onEdit={onEditFailed} />
  ) : null

  return (
    <ScrollArea
      className={styles.scrollArea}
      ref={scrollRef}
      aria-label={t("home:chat.log")}
      aria-live="polite"
      role="log"
      tabIndex={0}
      onScroll={(event) => {
        const scroll = event.currentTarget
        follow.current = Math.ceil(scroll.scrollTop + scroll.clientHeight) >= scroll.scrollHeight
      }}
    >
      <ol className={styles.log}>
        {entries.map(({ request, response }, index) => (
          <li className={styles.turn} key={request.turn_id}>
            <UserMessage request={request} revealedMessages={revealedMessages} />
            <AgentMessage completed={Boolean(response)}>
              {response ? (
                <Reply
                  request={request}
                  response={response}
                  revealedMessages={revealedMessages}
                  openQuestion={!active && index === turns.length - 1}
                  onAnswer={onAnswer}
                  onCustomAnswer={onCustomAnswer}
                  inlineOffer={
                    Boolean(response.offer) &&
                    JSON.stringify(response.offer) !==
                      JSON.stringify(turns[index - 1]?.response.offer)
                  }
                />
              ) : (
                waiting
              )}
            </AgentMessage>
          </li>
        ))}
      </ol>
    </ScrollArea>
  )
}
