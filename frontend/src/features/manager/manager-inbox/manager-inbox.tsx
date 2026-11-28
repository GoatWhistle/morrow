import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { useTheme } from "@/shared/theme"
import { Button, EmptyState, ErrorState, ScrollArea, Skeleton } from "@/shared/ui"
import {
  isManagerAccessDenied,
  type ManagerSession,
  managerKeys,
  useManagerMode,
  useManagerQueue,
} from "../manager.queries"
import { ManagerAccess } from "../manager-access/manager-access"
import { ManagerQueue } from "../manager-queue/manager-queue"
import { ManagerThread } from "../manager-thread/manager-thread"
import styles from "./manager-inbox.module.css"

const ACCESS_STORAGE_KEY = "morrow.manager.access"

function readSession(): ManagerSession | null {
  try {
    const key = sessionStorage.getItem(ACCESS_STORAGE_KEY)
    return key ? { key, scope: crypto.randomUUID() } : null
  } catch {
    return null
  }
}

function writeKey(key: string | null) {
  try {
    if (key) sessionStorage.setItem(ACCESS_STORAGE_KEY, key)
    else sessionStorage.removeItem(ACCESS_STORAGE_KEY)
  } catch {
    return
  }
}

interface ManagerDeskProps {
  readonly session: ManagerSession
  readonly onDenied: () => void
  readonly onSignOut?: (() => void) | undefined
}

function ManagerDesk({ session, onDenied, onSignOut }: ManagerDeskProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const [chosen, setChosen] = useState<string | null>(null)
  const rail = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const queue = useManagerQueue(session)
  const now = queue.dataUpdatedAt
  const denied = isManagerAccessDenied(queue.error)
  useEffect(() => {
    if (denied) onDenied()
  }, [denied, onDenied])

  function select(id: string) {
    setChosen(id)
    requestAnimationFrame(() => panel.current?.focus())
  }

  function back() {
    setChosen(null)
    requestAnimationFrame(() =>
      (document.getElementById(`ticket-${chosen}`) ?? rail.current)?.focus(),
    )
  }

  if (denied) return null
  return (
    <div className={styles.desk} data-chosen={chosen !== null}>
      <div className={styles.queue} ref={rail} tabIndex={-1}>
        <ManagerQueue
          queue={queue}
          chosen={chosen}
          now={now}
          onSelect={select}
          onSignOut={onSignOut}
        />
      </div>
      <section
        className={styles.detail}
        aria-label={t("manager:thread.title")}
        tabIndex={-1}
        ref={panel}
      >
        {chosen ? (
          <ScrollArea className={styles.threadView} key={chosen}>
            <div className={styles.back}>
              <Button icon="back" variant="ghost" onClick={back}>
                {t("manager:queue.back")}
              </Button>
              {onSignOut ? (
                <Button variant="ghost" onClick={onSignOut}>
                  {t("manager:access.signOut")}
                </Button>
              ) : null}
            </div>
            <ManagerThread session={session} id={chosen} now={now} />
          </ScrollArea>
        ) : queue.data ? (
          <EmptyState
            className={styles.placeholder}
            title={t(queue.data.length ? "manager:queue.select" : "manager:queue.empty")}
            description={t(
              queue.data.length ? "manager:queue.selectDetail" : "manager:queue.emptyDetail",
            )}
            icon={
              <span className={styles.exchange} aria-hidden="true">
                <span className={styles.customerBubble} />
                <img src={`/brand/agent-${theme}.svg`} alt="" width={64} height={64} />
              </span>
            }
          />
        ) : null}
      </section>
    </div>
  )
}

export function ManagerInbox() {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const cache = useQueryClient()
  const mode = useManagerMode()
  const [demoSession] = useState(() => ({ key: "", scope: crypto.randomUUID() }))
  const [session, setSession] = useState(readSession)
  const [rejected, setRejected] = useState(false)

  function signIn(key: string) {
    writeKey(key)
    setRejected(false)
    setSession({ key, scope: crypto.randomUUID() })
  }

  function signOut(denied = false) {
    if (session) cache.removeQueries({ queryKey: managerKeys.session(session.scope) })
    writeKey(null)
    setSession(null)
    setRejected(denied)
  }

  if (mode.isPending) {
    return (
      <div className={styles.gate} role="status" aria-label={t("common:state.loading")}>
        <Skeleton lines={3} />
      </div>
    )
  }
  if (mode.error) {
    return (
      <div className={styles.gate}>
        <ErrorState
          title={t("manager:queue.loadError")}
          description={errorText(mode.error)}
          onRetry={() => void mode.refetch()}
          retryPending={mode.isFetching}
        />
      </div>
    )
  }
  if (mode.data?.demo) {
    return (
      <ManagerDesk
        session={demoSession}
        onDenied={() => void mode.refetch()}
        key={demoSession.scope}
      />
    )
  }
  return session ? (
    <ManagerDesk
      session={session}
      onDenied={() => signOut(true)}
      onSignOut={() => signOut()}
      key={session.scope}
    />
  ) : (
    <div className={styles.gate}>
      <ManagerAccess rejected={rejected} onSignIn={signIn} />
    </div>
  )
}
