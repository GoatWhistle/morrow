import { clsx } from "clsx"
import { type ReactNode, useLayoutEffect, useRef } from "react"
import type { Presence } from "@/shared/motion"
import styles from "./dialog.module.css"

export interface DialogProps {
  readonly labelledBy: string
  readonly onDismiss: () => void
  readonly children: ReactNode
  readonly className?: string | undefined
  readonly presence?: Presence
  readonly instant?: boolean
}

export function DialogTitle({
  id,
  children,
}: {
  readonly id: string
  readonly children: ReactNode
}) {
  return <h2 id={id}>{children}</h2>
}

export function Dialog({
  labelledBy,
  onDismiss,
  children,
  className,
  presence,
  instant,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={clsx(styles.dialog, className)}
      data-state={presence?.state ?? "open"}
      data-instant={instant}
      inert={presence?.state === "closed"}
      onTransitionEnd={presence?.onTransitionEnd}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
    >
      {children}
    </dialog>
  )
}
