import { useState } from "react"
import { ConsultationWorkspace } from "@/features/consultation"
import { Storefront } from "@/features/storefront"
import { useDocumentTitle } from "@/shared/i18n"
import styles from "./home-page.module.css"
import { StorePreferences } from "./store-preferences"

export function HomePage() {
  const [productRequest, setProductRequest] = useState<{
    readonly id: string
    readonly name: string
    readonly sequence: number
  } | null>(null)
  useDocumentTitle(null)
  return (
    <div className={styles.page}>
      <Storefront
        preferences={<StorePreferences />}
        onAsk={(offer) =>
          setProductRequest((previous) => ({ ...offer, sequence: (previous?.sequence ?? 0) + 1 }))
        }
      />
      <ConsultationWorkspace productRequest={productRequest} />
    </div>
  )
}
