import { useEffect, useEffectEvent, useId, useRef, useState } from "react"
import { useTranslation } from "@/shared/i18n"
import { withViewTransition } from "@/shared/motion"
import { useTheme } from "@/shared/theme"
import { Button, Dialog, Icon } from "@/shared/ui"
import { ChatRail } from "../chat-rail/chat-rail"
import { Composer } from "../composer/composer"
import { Conversation } from "../conversation/conversation"
import { ConversationStart, type EntryPath } from "../conversation-start/conversation-start"
import { useConsultation } from "../use-consultation"
import styles from "./consultation-workspace.module.css"
import { useChatSurface } from "./use-chat-surface"

export interface ConsultationWorkspaceProps {
  readonly viewer?: string
  readonly productRequest?: {
    readonly id: string
    readonly name: string
    readonly sequence: number
  } | null
}

export function ConsultationWorkspace({
  productRequest,
  viewer = "guest",
}: ConsultationWorkspaceProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const consultation = useConsultation(viewer)
  const [path, setPath] = useState<EntryPath | null>(null)
  const [generation, setGeneration] = useState(0)
  const revealedMessages = useRef(new Set<string>())
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const { wide, instant, surface, launcher, launcherRef, open, show, dismiss } = useChatSurface()
  const lastOpener = useRef<number | null>(null)
  const lastRequest = useRef<number | null>(null)
  const titleId = useId()
  const { handoff, started } = consultation

  const showOffer = useEffectEvent(
    (request: NonNullable<ConsultationWorkspaceProps["productRequest"]>, waiting: boolean) => {
      if (lastOpener.current !== request.sequence) {
        lastOpener.current = request.sequence
        show(document.activeElement, false)
      }
      if (waiting || lastRequest.current === request.sequence) return
      lastRequest.current = request.sequence
      setPath("offer")
      consultation.prepareProduct(
        t("home:chat.productDraft", { name: request.name, id: request.id }),
      )
      requestAnimationFrame(() => inputRef.current?.focus())
    },
  )

  useEffect(() => {
    if (productRequest && lastRequest.current !== productRequest.sequence)
      showOffer(productRequest, consultation.pending)
  }, [productRequest, consultation.pending])

  function choosePath(next: EntryPath) {
    setPath(next)
    inputRef.current?.focus()
  }

  function restart(keyboard: boolean) {
    function reset() {
      consultation.restart()
      revealedMessages.current.clear()
      setPath(null)
      setGeneration((previous) => previous + 1)
      inputRef.current?.focus()
    }
    if (keyboard) reset()
    else void withViewTransition("focus", reset)
  }

  function editFailed() {
    consultation.editFailed()
    inputRef.current?.focus()
  }

  const launchButton = launcher.mounted ? (
    <Button
      ref={launcherRef}
      variant="secondary"
      className={styles.launcher}
      data-state={launcher.state}
      data-instant={instant}
      inert={open}
      onTransitionEnd={launcher.onTransitionEnd}
      data-mobile={!wide}
      aria-label={t("home:chat.open")}
      aria-haspopup={wide ? undefined : "dialog"}
      aria-expanded={false}
      onClick={(event) => {
        show(launcherRef.current, event.detail === 0)
        if (wide) requestAnimationFrame(() => inputRef.current?.focus())
      }}
    >
      <span className={styles.launcherLabel}>
        <img src={`/brand/agent-${theme}.svg`} alt="" />
        <img src={`/brand/wordmark-${theme}.svg`} alt="" />
        <span className={styles.launcherAction}>
          {t("home:chat.launcherAction")}
          <Icon name="up" size="sm" />
        </span>
      </span>
    </Button>
  ) : null

  const panel = (
    <>
      <header className={styles.header}>
        <div className={styles.identity}>
          <img
            id={titleId}
            className={styles.wordmark}
            src={`/brand/wordmark-${theme}.svg`}
            alt={t("home:chat.brand")}
          />
        </div>
        {started || consultation.draft || path ? (
          <Button
            className={styles.tool}
            variant="ghost"
            aria-label={t("home:chat.restart")}
            title={t("home:chat.restart")}
            onClick={(event) => restart(event.detail === 0)}
            disabled={consultation.pending}
          >
            <Icon name="new-chat" />
          </Button>
        ) : null}
        <Button
          className={styles.tool}
          variant="ghost"
          aria-label={t("home:chat.close")}
          title={t("home:chat.close")}
          onClick={(event) => dismiss(event.detail === 0)}
        >
          <Icon name="close" />
        </Button>
      </header>
      <div className={styles.body} key={generation}>
        {started ? (
          <Conversation
            revealedMessages={revealedMessages.current}
            turns={consultation.turns}
            active={consultation.active}
            error={consultation.error}
            pending={consultation.pending}
            handoff={handoff}
            onRetry={consultation.retry}
            onEditFailed={consultation.canEditFailed ? editFailed : undefined}
            onAnswer={consultation.submit}
            onCustomAnswer={() => inputRef.current?.focus()}
          />
        ) : (
          <ConversationStart path={path} onSelect={choosePath} />
        )}
      </div>
      <Composer
        draftVersion={generation}
        draft={consultation.draft}
        onChange={consultation.setDraft}
        onSend={consultation.submit}
        readOnly={consultation.readOnly}
        pending={consultation.pending}
        answering={Boolean(consultation.lastTurn?.question)}
        manager={handoff !== null}
        path={started ? null : path}
        inputRef={inputRef}
      />
    </>
  )

  return (
    <>
      {!surface.mounted ? null : wide ? (
        <ChatRail className={styles.rail} labelledBy={titleId} presence={surface} instant={instant}>
          {panel}
        </ChatRail>
      ) : (
        <Dialog
          labelledBy={titleId}
          onDismiss={() => dismiss(true)}
          className={styles.dialog}
          presence={surface}
          instant={instant}
        >
          {panel}
        </Dialog>
      )}
      {launchButton}
    </>
  )
}
