import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { useTranslation } from "@/shared/i18n"
import type { Presence } from "@/shared/motion"
import styles from "./chat-rail.module.css"

const widthKey = "morrow-chat-width"
const minimumWidth = 320
const keyboardStep = 24

function readWidth() {
  try {
    const stored = Number(localStorage.getItem(widthKey))
    return Number.isFinite(stored) && stored >= minimumWidth ? stored : null
  } catch {
    return null
  }
}

function viewportWidth() {
  return document.documentElement.clientWidth || window.innerWidth
}

interface ChatRailProps {
  readonly presence: Presence
  readonly instant: boolean
  readonly className: string | undefined
  readonly labelledBy: string
  readonly children: ReactNode
}

export function ChatRail({ className, labelledBy, children, presence, instant }: ChatRailProps) {
  const { t } = useTranslation()
  const panelId = useId()
  const [viewport, setViewport] = useState(viewportWidth)
  const [preferred, setPreferred] = useState(readWidth)
  const [preview, setPreview] = useState<number | null>(null)
  const drag = useRef<{ pointerId: number; x: number; width: number } | null>(null)
  const maximumWidth = Math.max(minimumWidth, Math.floor(viewport / 2))
  const defaultWidth = Math.round(Math.min(420, Math.max(344, viewport * 0.29)))

  function clamp(value: number) {
    return Math.round(Math.max(minimumWidth, Math.min(maximumWidth, value)))
  }

  const width = clamp(preview ?? preferred ?? defaultWidth)

  useEffect(() => {
    const sync = () => setViewport(viewportWidth())
    window.addEventListener("resize", sync)
    return () => window.removeEventListener("resize", sync)
  }, [])

  function commit(value: number) {
    const next = clamp(value)
    setPreferred(next)
    try {
      localStorage.setItem(widthKey, String(next))
    } catch {
      return
    }
  }

  function start(event: PointerEvent<HTMLHRElement>) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerId: event.pointerId, x: event.clientX, width }
  }

  function resize(event: PointerEvent<HTMLHRElement>) {
    const start = drag.current
    if (!start || start.pointerId !== event.pointerId) return
    const next = clamp(start.width + start.x - event.clientX)
    if (event.type === "pointerup") {
      if (next !== start.width) commit(next)
      cancel()
    } else {
      setPreview(next)
    }
  }

  function cancel() {
    drag.current = null
    setPreview(null)
  }

  function keyDown(event: KeyboardEvent<HTMLHRElement>) {
    const widths: Record<string, number> = {
      ArrowLeft: width + keyboardStep,
      ArrowRight: width - keyboardStep,
      Home: minimumWidth,
      End: maximumWidth,
    }
    const next = widths[event.key]
    if (next === undefined) return
    event.preventDefault()
    commit(next)
  }

  return (
    <aside
      id={panelId}
      className={className}
      data-chat-rail=""
      data-state={presence.state}
      data-instant={instant}
      inert={presence.state === "closed"}
      onTransitionEnd={presence.onTransitionEnd}
      aria-labelledby={labelledBy}
      style={{ inlineSize: width }}
    >
      <hr
        className={styles.divider}
        tabIndex={0}
        aria-controls={panelId}
        aria-label={t("home:chat.resize")}
        title={t("home:chat.resize")}
        aria-orientation="vertical"
        aria-valuemin={minimumWidth}
        aria-valuemax={maximumWidth}
        aria-valuenow={width}
        aria-valuetext={t("home:chat.panelWidth", { width })}
        onPointerDown={start}
        onPointerMove={resize}
        onPointerUp={resize}
        onLostPointerCapture={cancel}
        onKeyDown={keyDown}
      />
      {children}
    </aside>
  )
}
