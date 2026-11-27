import { useRef } from "react"
import { OfferCard } from "@/entities/catalog-offer"
import { useMediaQuery } from "@/shared/hooks/use-media-query"
import { useTranslation } from "@/shared/i18n"
import { Swap } from "@/shared/motion"
import { useTheme } from "@/shared/theme"
import { Button, Card, EmptyState } from "@/shared/ui"
import { Composer } from "../composer/composer"
import { Conversation } from "../conversation/conversation"
import { useConsultation } from "../use-consultation"
import styles from "./consultation-workspace.module.css"

export function ConsultationWorkspace() {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const consultation = useConsultation()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const wide = useMediaQuery("(min-width: 64rem)")
  const offer = consultation.lastTurn?.offer
  const started = consultation.turns.length > 0 || consultation.active !== null

  function fillPrompt(prompt: string) {
    consultation.setDraft(prompt)
    inputRef.current?.focus()
  }

  function restart() {
    consultation.restart()
    inputRef.current?.focus()
  }

  function editFailed() {
    consultation.editFailed()
    inputRef.current?.focus()
  }

  return (
    <div className={styles.workspace}>
      <Card
        title={t("home:chat.title")}
        className={styles.chat}
        actions={
          started ? (
            <Button
              variant="secondary"
              icon="new-chat"
              onClick={restart}
              disabled={consultation.pending}
            >
              {t("home:chat.restart")}
            </Button>
          ) : undefined
        }
      >
        {started ? (
          <Conversation
            turns={consultation.turns}
            active={consultation.active}
            error={consultation.error}
            pending={consultation.pending}
            wide={wide}
            onRetry={consultation.retry}
            onEditFailed={consultation.canEditFailed ? editFailed : undefined}
            onAnswer={consultation.submit}
            onCustomAnswer={() => inputRef.current?.focus()}
          />
        ) : (
          <div className={styles.welcome}>
            <div className={styles.intro}>
              <img className={styles.avatar} src={`/brand/agent-${theme}.svg`} alt="" />
              <p className={styles.promptTitle}>{t("home:chat.examples")}</p>
            </div>
            <div className={styles.prompts}>
              <Button
                className={styles.prompt}
                variant="secondary"
                icon="product"
                onClick={() => fillPrompt(t("home:chat.promptProduct"))}
              >
                {t("home:chat.promptProduct")}
              </Button>
              <Button
                className={styles.prompt}
                variant="secondary"
                icon="chat"
                onClick={() => fillPrompt(t("home:chat.promptNeed"))}
              >
                {t("home:chat.promptNeed")}
              </Button>
            </div>
          </div>
        )}
        <Composer
          draft={consultation.draft}
          onChange={consultation.setDraft}
          onSend={consultation.submit}
          readOnly={consultation.active !== null}
          pending={consultation.pending}
          answering={Boolean(consultation.lastTurn?.question)}
          inputRef={inputRef}
        />
      </Card>
      {wide ? (
        <Swap as="div" className={styles.selection} swapKey={offer?.offer_id ?? "empty"}>
          {offer ? (
            <OfferCard offer={offer} />
          ) : (
            <Card as="aside">
              <EmptyState
                icon="product"
                title={t("home:offer.placeholderTitle")}
                description={t("home:offer.placeholderDescription")}
              />
            </Card>
          )}
        </Swap>
      ) : null}
    </div>
  )
}
