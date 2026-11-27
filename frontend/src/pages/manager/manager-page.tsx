import { ManagerInbox } from "@/features/manager"
import { useDocumentTitle, useTranslation } from "@/shared/i18n"

export function ManagerPage() {
  const { t } = useTranslation()
  useDocumentTitle(t("manager:title"))

  return <ManagerInbox />
}
