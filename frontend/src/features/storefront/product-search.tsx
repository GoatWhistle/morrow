import { useRef } from "react"
import { useTranslation } from "@/shared/i18n"
import { Button, Icon } from "@/shared/ui"
import styles from "./product-search.module.css"
import { ShopGlyph } from "./shop-glyph"

interface SearchProps {
  readonly draft: string
  readonly onDraft: (value: string) => void
  readonly onSearch: (value: string) => void
}

export function ProductSearch({ draft, onDraft, onSearch }: SearchProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  return (
    <search className={styles.search}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          onSearch(draft)
        }}
      >
        <span className={styles.glass}>
          <ShopGlyph name="store-search" />
        </span>
        <input
          className={styles.input}
          ref={input}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label={t("store:search.label")}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          placeholder={t("store:search.placeholder")}
          maxLength={200}
        />
        {draft.length > 0 ? (
          <Button
            className={styles.clear}
            variant="ghost"
            aria-label={t("store:search.erase")}
            onClick={() => {
              onDraft("")
              input.current?.focus()
            }}
          >
            <Icon name="close" size="sm" />
          </Button>
        ) : null}
        <Button type="submit" className={styles.submit} variant="ghost">
          {t("store:search.submit")}
        </Button>
      </form>
    </search>
  )
}
