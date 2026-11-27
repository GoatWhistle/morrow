import { useState } from "react"
import { ConsultationWorkspace } from "@/features/consultation"
import { Storefront } from "@/features/storefront"
import { useDocumentTitle } from "@/shared/i18n"
import styles from "./home-page.module.css"
import { StorePreferences } from "./store-preferences"
import { useCustomerSession } from "./use-customer-session"

export function HomePage() {
  const [productRequest, setProductRequest] = useState<{
    readonly id: string
    readonly name: string
    readonly sequence: number
  } | null>(null)
  const customer = useCustomerSession()
  const viewer = customer.id ?? "guest"
  useDocumentTitle(null)
  return (
    <div className={styles.page}>
      <Storefront
        account={customer.account}
        preferences={<StorePreferences />}
        onAsk={(offer) =>
          setProductRequest((previous) => ({ ...offer, sequence: (previous?.sequence ?? 0) + 1 }))
        }
      />
      <ConsultationWorkspace key={viewer} viewer={viewer} productRequest={productRequest} />
    </div>
  )
}
