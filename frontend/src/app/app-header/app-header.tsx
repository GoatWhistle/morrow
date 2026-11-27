import { Link } from "react-router"
import { LocaleSwitch } from "@/features/locale-switch"
import { ThemeSwitch } from "@/features/theme-switch"
import { useTranslation } from "@/shared/i18n"
import { useTheme } from "@/shared/theme"
import styles from "./app-header.module.css"

export function AppHeader() {
  const { t } = useTranslation()
  const { theme } = useTheme()
  return (
    <header className={styles.header}>
      <Link to="/" viewTransition className={styles.brand}>
        <img
          src={`/brand/lockup-${theme}.svg`}
          alt={t("common:app.name")}
          width={144}
          height={23}
        />
      </Link>
      <div className={styles.controls}>
        <LocaleSwitch />
        <ThemeSwitch />
      </div>
    </header>
  )
}
