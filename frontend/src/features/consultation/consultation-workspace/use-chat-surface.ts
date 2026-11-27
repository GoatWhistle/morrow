import { useEffect, useRef, useState } from "react"
import { useMediaQuery } from "@/shared/hooks/use-media-query"
import { usePresence, useReducedMotion } from "@/shared/motion"

export function useChatSurface() {
  const wide = useMediaQuery("(min-width: 68.75rem)")
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const instant = useReducedMotion() || keyboard
  const open = wide ? desktopOpen : mobileOpen
  const setOpen = wide ? setDesktopOpen : setMobileOpen
  const desktop = usePresence(wide && desktopOpen, "--dur-exit", instant)
  const mobile = usePresence(!wide && mobileOpen, "--dur-exit", instant)
  const launcher = usePresence(!open, "--dur-exit", instant)
  const surface = wide ? desktop : mobile
  const launcherRef = useRef<HTMLButtonElement>(null)
  const origin = useRef<HTMLElement | null>(null)
  const restoreFocus = useRef(false)

  function show(trigger: Element | null, fromKeyboard: boolean) {
    restoreFocus.current = false
    origin.current = trigger instanceof HTMLElement ? trigger : null
    setKeyboard(fromKeyboard)
    setOpen(true)
  }

  function dismiss(fromKeyboard: boolean) {
    setKeyboard(fromKeyboard)
    restoreFocus.current = true
    setOpen(false)
  }

  useEffect(() => {
    if (surface.mounted || !restoreFocus.current) return
    const frame = requestAnimationFrame(() => {
      restoreFocus.current = false
      const target = origin.current
      if (target?.isConnected && target !== document.body) target.focus({ preventScroll: true })
      else launcherRef.current?.focus({ preventScroll: true })
      origin.current = null
    })
    return () => cancelAnimationFrame(frame)
  }, [surface.mounted])

  return { wide, instant, open, surface, launcher, launcherRef, show, dismiss }
}
