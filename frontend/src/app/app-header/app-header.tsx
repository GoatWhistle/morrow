import { Link, useLocation, useNavigate } from "react-router"
import { LocaleSwitch } from "@/features/locale-switch"
import { ThemeSwitch } from "@/features/theme-switch"
import { useTranslation } from "@/shared/i18n"
import { useTheme } from "@/shared/theme"
import { Button, ButtonLink } from "@/shared/ui"
import styles from "./app-header.module.css"

interface AppHeaderProps {
  readonly sectionTitle?: string | undefined
}

export function AppHeader({ sectionTitle }: AppHeaderProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { state } = useLocation()
  const navigate = useNavigate()
  const fromStorefront = state?.fromStorefront === true
  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <Link to="/" viewTransition className={styles.brand}>
          <img
            src={`/brand/lockup-${theme}.svg`}
            alt={t("common:app.name")}
            width={144}
            height={23}
          />
        </Link>
        {sectionTitle ? (
          <h1 className={styles.sectionTitle} data-page-heading="" tabIndex={-1}>
            {sectionTitle}
          </h1>
        ) : null}
      </div>
      <div className={styles.controls}>
        {sectionTitle &&
          (fromStorefront ? (
            <Button icon="back" variant="secondary" onClick={() => void navigate(-1)}>
              {t("manager:backToStore")}
            </Button>
          ) : (
            <ButtonLink icon="back" variant="secondary" to="/">
              {t("manager:backToStore")}
            </ButtonLink>
          ))}
        <LocaleSwitch />
        <ThemeSwitch />
      </div>
    </header>
  )
}
