import { clsx } from "clsx"
import type { HTMLAttributes, Ref } from "react"
import styles from "./scroll-area.module.css"

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  readonly ref?: Ref<HTMLDivElement> | undefined
}

export function ScrollArea({ className, ...rest }: ScrollAreaProps) {
  return <div className={clsx(styles.viewport, className)} {...rest} />
}
