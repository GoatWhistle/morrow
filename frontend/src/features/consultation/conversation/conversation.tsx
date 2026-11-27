import { useLayoutEffect, useRef } from "react"
import { OfferCard } from "@/entities/catalog-offer"
import { type Locale, useErrorText, useTranslation } from "@/shared/i18n"
import { useLoadingIndicator } from "@/shared/motion"
import { useTheme } from "@/shared/theme"
import { Button, ErrorState, ExternalLink, ScrollArea, Skeleton } from "@/shared/ui"
import type { TurnRequest, TurnResponse } from "../consultation.queries"
import type { CompletedTurn } from "../use-consultation"
import styles from "./conversation.module.css"

interface ReplyProps {
  readonly turn: CompletedTurn
  readonly inlineOffer: boolean
  readonly openQuestion: boolean
  readonly onAnswer: (answer: string) => void
  readonly onCustomAnswer: () => void
}

function contentLocale(text: string, locale: Locale): Locale {
  return /\p{Script=Cyrillic}/u.test(text) ? "ru" : locale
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
  turn: { request, response },
  inlineOffer,
  openQuestion,
  onAnswer,
  onCustomAnswer,
}: ReplyProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()

  return (
    <li className={styles.turn}>
      <div className={styles.userMessage}>
        <span className={styles.speaker}>{t("home:chat.you")}</span>
        <p lang={request.locale}>{request.message}</p>
      </div>
      <div className={styles.assistantMessage}>
        <img className={styles.avatar} src={`/brand/agent-${theme}.svg`} alt="" />
        <div>
          <span className={styles.speaker}>{t("home:chat.assistant")}</span>
          <div className={styles.answer} lang={request.locale}>
            {response.message ? <p>{response.message}</p> : null}
            <ClaimList claims={response.claims} locale={request.locale} />
            {openQuestion && response.question ? (
              <fieldset className={styles.choices} aria-label={t("home:chat.answerChoices")}>
                {response.question.options.map((option) => (
                  <Button key={option} variant="secondary" onClick={() => onAnswer(option)}>
                    {option}
                  </Button>
                ))}
                <Button variant="ghost" onClick={onCustomAnswer}>
                  {t("home:chat.customAnswer")}
                </Button>
              </fieldset>
            ) : null}
          </div>
        </div>
      </div>
      {inlineOffer && response.offer ? <OfferCard offer={response.offer} /> : null}
    </li>
  )
}

export interface ConversationProps {
  readonly turns: readonly CompletedTurn[]
  readonly active: TurnRequest | null
  readonly error: unknown
  readonly pending: boolean
  readonly wide: boolean
  readonly onRetry: () => void
  readonly onEditFailed?: (() => void) | undefined
  readonly onAnswer: (answer: string) => void
  readonly onCustomAnswer: () => void
}

export function Conversation({
  turns,
  active,
  error,
  pending,
  wide,
  onRetry,
  onEditFailed,
  onAnswer,
  onCustomAnswer,
}: ConversationProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const scrollRef = useRef<HTMLDivElement>(null)
  const indicator = useLoadingIndicator({ pending, hasData: false })

  const scrollKey = active ? `${active.turn_id}:${indicator}` : turns.at(-1)?.request.turn_id

  useLayoutEffect(() => {
    if (scrollKey && wide && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [scrollKey, wide])

  return (
    <ScrollArea
      className={styles.scrollArea}
      ref={scrollRef}
      aria-label={t("home:chat.log")}
      aria-live="polite"
      role="log"
      tabIndex={wide ? 0 : undefined}
    >
      <ol className={styles.log}>
        {turns.map((turn, index) => (
          <Reply
            key={turn.request.turn_id}
            turn={turn}
            openQuestion={!active && index === turns.length - 1}
            onAnswer={onAnswer}
            onCustomAnswer={onCustomAnswer}
            inlineOffer={
              !wide && turn.response.offer?.offer_id !== turns[index - 1]?.response.offer?.offer_id
            }
          />
        ))}
        {active && (
          <li className={styles.turn}>
            <div className={styles.userMessage}>
              <span className={styles.speaker}>{t("home:chat.you")}</span>
              <p lang={active.locale}>{active.message}</p>
            </div>
            {error ? (
              <ErrorState
                title={t("home:chat.error")}
                description={errorText(error)}
                onRetry={onRetry}
                retryPending={pending}
                secondaryAction={
                  onEditFailed ? (
                    <Button variant="ghost" size="compact" onClick={onEditFailed}>
                      {t("home:chat.editMessage")}
                    </Button>
                  ) : null
                }
              />
            ) : (
              <div className={styles.assistantMessage} role="status" aria-busy={pending}>
                <span className={styles.speaker}>{t("home:chat.pending")}</span>
                {indicator === "skeleton" ? <Skeleton lines={2} /> : null}
              </div>
            )}
          </li>
        )}
      </ol>
    </ScrollArea>
  )
}
