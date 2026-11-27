import { clsx } from "clsx"
import type { ReactNode } from "react"
import { useTheme } from "@/shared/theme"
import styles from "./agent-message.module.css"

interface AgentMessageProps {
  readonly children: ReactNode
  readonly className?: string | undefined
  readonly role?: "status"
  readonly completed?: boolean
}

export function AgentMessage({ children, className, role, completed }: AgentMessageProps) {
  const { theme } = useTheme()
  return (
    <div
      className={clsx(styles.message, className)}
      role={role}
      data-reply={completed ? "" : undefined}
    >
      <img className={styles.avatar} src={`/brand/agent-${theme}.svg`} alt="" />
      {children}
    </div>
  )
}
