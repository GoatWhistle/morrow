import { Outlet, ScrollRestoration, useMatch } from "react-router"
import { useTranslation } from "@/shared/i18n"
import { AppHeader } from "../app-header/app-header"
import styles from "./root-layout.module.css"
import { useRouteFocus } from "./use-route-focus"

export function RootLayout() {
  const { t } = useTranslation()
  const storefront = useMatch("/") !== null
  useRouteFocus()
  return (
    <div className={storefront ? styles.storeShell : styles.shell}>
      <a className={styles.skip} href="#main">
        {t("common:shell.skip")}
      </a>
      {storefront ? null : <AppHeader />}
      <main id="main" tabIndex={-1} className={storefront ? styles.storeMain : styles.main}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}
