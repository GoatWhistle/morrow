import { type FormEvent, useState } from "react"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { Button, Card } from "@/shared/ui"
import { isManagerAccessDenied, useManagerAccess } from "../manager.queries"
import styles from "./manager-access.module.css"

interface ManagerAccessProps {
  readonly rejected: boolean
  readonly onSignIn: (key: string) => void
}

export function ManagerAccess({ rejected, onSignIn }: ManagerAccessProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const [draft, setDraft] = useState("")
  const checkAccess = useManagerAccess()
  const key = draft.trim()
  const error = checkAccess.error
  const denied = isManagerAccessDenied(error) || (rejected && !error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (key === "" || checkAccess.isPending) return
    checkAccess.mutate(key, { onSuccess: () => onSignIn(key) })
  }

  return (
    <Card title={t("manager:access.title")} className={styles.access}>
      <form className={styles.form} onSubmit={submit} aria-busy={checkAccess.isPending}>
        <label className={styles.label} htmlFor="manager-access-key">
          {t("manager:access.key")}
        </label>
        <input
          className={styles.key}
          id="manager-access-key"
          type="password"
          autoComplete="current-password"
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          aria-invalid={denied || undefined}
          aria-describedby={error || denied ? "manager-access-error" : undefined}
          autoCapitalize="none"
          spellCheck={false}
        />
        {error || denied ? (
          <p className={styles.error} id="manager-access-error" role="alert">
            {denied ? t("manager:access.rejected") : errorText(error)}
          </p>
        ) : null}
        <Button
          className={styles.signIn}
          icon="chat"
          type="submit"
          disabled={key === ""}
          pending={checkAccess.isPending}
        >
          {t("manager:access.signIn")}
        </Button>
      </form>
    </Card>
  )
}
