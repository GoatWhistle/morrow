import { clsx } from "clsx"
import type { ReactNode } from "react"
import { Icon } from "../icon/icon"
import styles from "./external-link.module.css"

export interface ExternalLinkProps {
  readonly href: string
  readonly className?: string | undefined
  readonly children: ReactNode
}

export function ExternalLink({ href, className, children }: ExternalLinkProps) {
  if (!URL.canParse(href) || new URL(href).protocol !== "https:") return null

  return (
    <a className={clsx(styles.link, className)} href={href} target="_blank" rel="noreferrer">
      <Icon name="external" size="sm" />
      {children}
    </a>
  )
}
