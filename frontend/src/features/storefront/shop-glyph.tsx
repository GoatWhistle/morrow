import styles from "./storefront.module.css"

type ShopSymbol =
  | "menu"
  | "map-marker"
  | "store-search"
  | "store-cart"
  | "store-user"
  | "chevron-left"
  | "fire"

export function ShopGlyph({ name }: { readonly name: ShopSymbol }) {
  return (
    <svg className={styles.glyph} focusable="false" aria-hidden="true">
      <use href={`/store/interface.svg#${name}`} />
    </svg>
  )
}
