import type { ReactNode } from "react"
import styles from "./message-bubble.module.css"

export function MessageBubble({ children }: { readonly children: ReactNode }) {
  return <div className={styles.bubble}>{children}</div>
}
