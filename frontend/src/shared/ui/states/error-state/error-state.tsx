import { clsx } from "clsx"
import type { ReactNode } from "react"
import { useTranslation } from "../../../i18n"
import { Button } from "../../primitives/button/button"
import { Icon } from "../../primitives/icon/icon"
import styles from "./error-state.module.css"

export interface ErrorStateProps {
  readonly title: string
  readonly description?: ReactNode | undefined
  readonly onRetry?: (() => void) | undefined
  readonly retryPending?: boolean | undefined
  readonly secondaryAction?: ReactNode | undefined
  readonly className?: string | undefined
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryPending = false,
  secondaryAction,
  className,
}: ErrorStateProps) {
  const { t } = useTranslation()
  return (
    <div className={clsx(styles.error, className)} role="alert" data-motion="fade">
      <Icon name="alert" size="lg" className={styles.icon} />
      <p className={styles.title}>{title}</p>
      {description === undefined ? null : <p className={styles.description}>{description}</p>}
      {onRetry || secondaryAction ? (
        <div className={styles.actions}>
          {onRetry ? (
            <Button
              variant="secondary"
              size="compact"
              icon="retry"
              pending={retryPending}
              onClick={onRetry}
            >
              {t("common:action.retry")}
            </Button>
          ) : null}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}
