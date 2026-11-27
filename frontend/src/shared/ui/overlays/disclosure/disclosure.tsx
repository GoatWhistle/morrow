import { type ReactNode, useEffect, useRef, useState } from "react"
import { usePresence, useReducedMotion } from "@/shared/motion"
import { Icon, type IconName } from "../../primitives/icon/icon"
import styles from "./disclosure.module.css"

interface DisclosureProps {
  readonly label: string
  readonly icon: IconName
  readonly children: ReactNode
}

export function Disclosure({ label, icon, children }: DisclosureProps) {
  const [open, setOpen] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const instant = useReducedMotion() || keyboard
  const presence = usePresence(open, "--dur-exit", instant)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function dismissOutside(event: PointerEvent) {
      if (panel.current && !event.composedPath().includes(panel.current)) {
        setKeyboard(false)
        setOpen(false)
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !panel.current?.contains(document.activeElement)) return
      setKeyboard(true)
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener("pointerdown", dismissOutside)
    document.addEventListener("keydown", dismissOnEscape)
    return () => {
      document.removeEventListener("pointerdown", dismissOutside)
      document.removeEventListener("keydown", dismissOnEscape)
    }
  }, [open])
  return (
    <div className={styles.disclosure} ref={panel}>
      <button
        type="button"
        className={styles.trigger}
        ref={trigger}
        aria-label={label}
        aria-expanded={open}
        onClick={(event) => {
          setKeyboard(event.detail === 0)
          setOpen((previous) => !previous)
        }}
      >
        <Icon name={icon} />
      </button>
      {presence.mounted && (
        <div
          className={styles.popover}
          data-state={presence.state}
          data-instant={instant}
          inert={!open}
          onTransitionEnd={presence.onTransitionEnd}
        >
          {children}
        </div>
      )}
    </div>
  )
}
