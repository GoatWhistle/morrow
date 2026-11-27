import { type ReactNode, useEffect, useId, useRef, useState } from "react"
import { useTranslation } from "@/shared/i18n"
import { usePresence } from "@/shared/motion"
import { useTheme } from "@/shared/theme"
import { Button, ButtonLink, Icon } from "@/shared/ui"
import { ProductSearch } from "./product-search"
import { ShopGlyph } from "./shop-glyph"
import styles from "./shop-header.module.css"
import { office, origin as official } from "./store-links.json"

const topics = [
  ["offers", "/specials/"],
  ["vendors", "/vendors/"],
  ["office", office],
  ["protection", "/antivirusi-bezopasnost/bezopasnost-zaschita-informatsii/"],
  ["computers", "/computers/"],
  ["blog", "/blog/"],
] as const

const information = [
  ["business", "/b2b/"],
  ["delivery", "/delivery_info/"],
  ["contacts", "/contacts/"],
] as const

export interface DemoAccount {
  readonly signedIn: boolean
  readonly pending: boolean
  readonly failed: boolean
  readonly toggle: () => void
}

interface ShopHeaderProps {
  readonly account?: DemoAccount | undefined
  readonly instant: boolean
  readonly draft: string
  readonly onDraft: (value: string) => void
  readonly onSearch: (value: string) => void
  readonly onHome: () => void
  readonly preferences: ReactNode
}

export function ShopHeader({
  account,
  draft,
  onDraft,
  onSearch,
  onHome,
  preferences,
  instant,
}: ShopHeaderProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const presence = usePresence(expanded, "--dur-exit", instant)
  const departments = useId()
  const toggle = useRef<HTMLButtonElement>(null)
  const accountLabel = t(account?.signedIn ? "store:nav.demoLogout" : "store:nav.demoLogin")
  useEffect(() => {
    if (!expanded) return
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpanded(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener("keydown", dismiss)
    return () => document.removeEventListener("keydown", dismiss)
  }, [expanded])
  const infoLinks = information.map(([key, path]) => (
    <a key={key} href={official + path}>
      {t(`store:nav.${key}`)}
    </a>
  ))

  function navigate(value: string) {
    setExpanded(false)
    onSearch(value)
  }

  return (
    <header className={styles.header}>
      <div className={styles.utility}>
        <span className={styles.city}>
          <ShopGlyph name="map-marker" />
          {t("store:brand.city")}
        </span>
        <nav className={styles.info} aria-label={t("store:nav.info")}>
          {infoLinks}
        </nav>
        <a className={styles.phone} href="tel:+78002000860">
          {t("store:brand.phone")}
        </a>
      </div>
      <div className={styles.shopping}>
        <a
          href="/"
          className={styles.brand}
          onClick={(event) => {
            if (
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return
            event.preventDefault()
            setExpanded(false)
            onHome()
          }}
          aria-label={t("store:brand.home")}
        >
          <img
            src={theme === "dark" ? "/store/logo-dark.svg" : "/store/logo.svg"}
            alt=""
            width="188"
            height="28"
          />
        </a>
        <ProductSearch draft={draft} onDraft={onDraft} onSearch={navigate} />
        <nav className={styles.actions} aria-label={t("store:nav.account")}>
          {account ? null : (
            <a href={`${official}/user/login/`} aria-label={t("store:nav.login")}>
              <ShopGlyph name="store-user" />
              <span>{t("store:nav.login")}</span>
            </a>
          )}
          <a href={`${official}/basket/`} aria-label={t("store:nav.cart")}>
            <ShopGlyph name="store-cart" />
            <span>{t("store:nav.cart")}</span>
          </a>
        </nav>
        <div className={styles.preferences}>{preferences}</div>
      </div>
      <nav className={styles.demoActions} aria-label={t("store:nav.demoActions")}>
        {account ? (
          <Button
            variant="secondary"
            className={styles.demoAction}
            pending={account.pending}
            onClick={account.toggle}
          >
            <span className={styles.inline}>
              {account.signedIn ? (
                <Icon name="success" size="sm" />
              ) : (
                <ShopGlyph name="store-user" />
              )}
              {accountLabel}
            </span>
          </Button>
        ) : null}
        <ButtonLink
          to="/manager"
          state={{ fromStorefront: true }}
          icon="chat"
          className={styles.managerAction}
        >
          {t("manager:title")}
        </ButtonLink>
      </nav>
      {account?.failed ? <p role="status">{t("store:nav.demoError")}</p> : null}
      <nav className={styles.departments} aria-label={t("store:nav.sections")}>
        <Button
          className={styles.catalog}
          aria-label={t("store:nav.catalog")}
          onClick={() => navigate("")}
        >
          <span className={styles.inline}>
            <ShopGlyph name="menu" />
            {t("store:nav.catalog")}
          </span>
        </Button>
        <a className={styles.deals} href={official + topics[0][1]}>
          <ShopGlyph name="fire" />
          {t("store:topics.offers")}
        </a>
        <Button
          ref={toggle}
          className={styles.toggle}
          data-store-motion=""
          variant="ghost"
          aria-expanded={expanded}
          aria-controls={departments}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className={styles.inline}>
            {t("store:nav.more")}
            <ShopGlyph name="chevron-left" />
          </span>
        </Button>
        <div
          id={departments}
          className={styles.links}
          data-store-motion=""
          data-expanded={expanded}
          data-mounted={presence.mounted}
          inert={!expanded && presence.mounted}
          onTransitionEnd={presence.onTransitionEnd}
        >
          {topics.slice(1).map(([key, path]) => (
            <a key={key} href={official + path}>
              {t(`store:topics.${key}`)}
            </a>
          ))}
          <div className={styles.mobileContacts}>
            {infoLinks}
            <a href="tel:+78002000860">{t("store:brand.phone")}</a>
            <a href="mailto:sales.r@softline.com">{t("store:brand.mail")}</a>
          </div>
        </div>
      </nav>
    </header>
  )
}
