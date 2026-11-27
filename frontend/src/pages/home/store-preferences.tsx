import { LocaleSwitch } from "@/features/locale-switch"
import { ThemeSwitch } from "@/features/theme-switch"
import { useTranslation } from "@/shared/i18n"
import { Card, Disclosure } from "@/shared/ui"
import styles from "./store-preferences.module.css"

export function StorePreferences() {
  const { t } = useTranslation()
  return (
    <Disclosure label={t("common:shell.preferences")} icon="settings">
      <Card as="div" className={styles.panel}>
        <div className={styles.row}>
          <span>{t("common:language.legend")}</span>
          <LocaleSwitch />
        </div>
        <div className={styles.row}>
          <span>{t("common:theme.legend")}</span>
          <ThemeSwitch />
        </div>
      </Card>
    </Disclosure>
  )
}
