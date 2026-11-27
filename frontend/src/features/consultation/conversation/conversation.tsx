import { type AnimationEvent, useLayoutEffect, useState } from "react"
import { OfferCard } from "@/entities/catalog-offer"
import { type Locale, useLocale, useTranslation } from "@/shared/i18n"
import { prefersReducedMotion } from "@/shared/motion"
import { Button, ExternalLink, MessageBubble, ScrollArea } from "@/shared/ui"
import { AgentMessage } from "../agent-message/agent-message"
import type { TurnRequest, TurnResponse } from "../consultation.queries"
import { FailedReply } from "../failed-reply/failed-reply"
import type { CompletedTurn } from "../use-consultation"
import type { ManagerHandoffView } from "../use-manager-handoff"
import styles from "./conversation.module.css"
import { ManagerThread } from "./manager-thread"
import { useConversationScroll } from "./use-conversation-scroll"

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

interface UserMessageProps {
  readonly id: string
  readonly message: string
  readonly locale: Locale
  readonly revealedMessages: Set<string>
}

function UserMessage({ id, message, locale, revealedMessages }: UserMessageProps) {
  const { t } = useTranslation()
  const entrance = useMessageEntrance(revealedMessages, id)
  return (
    <div className={styles.userMessage} {...entrance}>
      <span className="visually-hidden">{t("home:chat.you")}</span>
      <p lang={locale}>{message}</p>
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
  readonly handoff: ManagerHandoffView | null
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
  handoff,
  onRetry,
  onEditFailed,
  onAnswer,
  onCustomAnswer,
}: ConversationProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const { scrollRef, onScroll } = useConversationScroll({
    activeId: active?.turn_id,
    lastCompleted: turns.at(-1)?.request.turn_id,
    error,
    handoff,
  })
  const entries = active ? [...turns, { request: active, response: null }] : turns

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
      onScroll={onScroll}
    >
      <ol className={styles.log}>
        {entries.map(({ request, response }, index) => (
          <li className={styles.turn} key={request.turn_id}>
            <UserMessage
              id={request.turn_id}
              message={request.message}
              locale={request.locale}
              revealedMessages={revealedMessages}
            />
            {response?.kind !== "handoff" ? (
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
            ) : null}
          </li>
        ))}
        {handoff ? (
          <ManagerThread
            handoff={handoff}
            renderCustomer={(id, message) => (
              <UserMessage
                id={id}
                message={message}
                locale={contentLocale(message, locale)}
                revealedMessages={revealedMessages}
              />
            )}
          />
        ) : null}
      </ol>
    </ScrollArea>
  )
}
