import { useId, useState } from "react"
import { useTranslation } from "@/shared/i18n"
import { useInputModality, usePresence, useReducedMotion } from "@/shared/motion"
import { Button, Dialog, Icon, ScrollArea } from "@/shared/ui"
import type { ManagerTicket } from "../manager.queries"
import { TicketContext } from "../ticket-context/ticket-context"
import styles from "./manager-thread.module.css"

export function CustomerDetailsButton({ context }: { readonly context: ManagerTicket["context"] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const labelId = useId()
  const modality = useInputModality()
  const reduced = useReducedMotion()
  const instant = modality.instant || reduced
  const presence = usePresence(open, "--dur-exit", instant)
  return (
    <>
      <Button
        className={styles.tool}
        icon="customer"
        size="compact"
        variant="secondary"
        aria-haspopup="dialog"
        aria-label={t("manager:customer.title")}
        title={t("manager:customer.title")}
        onKeyDown={modality.onKeyDown}
        onPointerDown={modality.onPointerDown}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setOpen(true)
        }}
      >
        <span className={styles.toolText}>{t("manager:customer.title")}</span>
      </Button>
      {presence.mounted ? (
        <Dialog
          labelledBy={labelId}
          className={styles.customerDialog}
          presence={presence}
          instant={instant}
          onDismiss={() => setOpen(false)}
        >
          <span id={labelId} className="visually-hidden">
            {t("manager:customer.title")}
          </span>
          <Button
            variant="ghost"
            className={styles.dismiss}
            aria-label={t("manager:customer.close")}
            title={t("manager:customer.close")}
            onKeyDown={modality.onKeyDown}
            onPointerDown={modality.onPointerDown}
            onClick={() => setOpen(false)}
          >
            <Icon name="close" size="sm" />
          </Button>
          <ScrollArea
            className={styles.customerScroll}
            role="region"
            aria-labelledby={labelId}
            tabIndex={0}
          >
            <TicketContext context={context} />
          </ScrollArea>
        </Dialog>
      ) : null}
    </>
  )
}
