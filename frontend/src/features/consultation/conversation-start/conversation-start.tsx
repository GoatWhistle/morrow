import { useTranslation } from "@/shared/i18n"
import { useTheme } from "@/shared/theme"
import { Button, Icon, MessageBubble, ScrollArea } from "@/shared/ui"
import { AgentMessage } from "../agent-message/agent-message"
import styles from "./conversation-start.module.css"

export type EntryPath = "product" | "need" | "offer"

interface ConversationStartProps {
  readonly path: EntryPath | null
  readonly onSelect: (path: EntryPath) => void
}

const prompts = {
  product: ["home:chat.promptProduct", "home:chat.promptProductHint"],
  need: ["home:chat.promptNeed", "home:chat.promptNeedHint"],
  offer: ["home:chat.offerQuestion", "home:chat.offerQuestionHint"],
} as const

export function ConversationStart({ path, onSelect }: ConversationStartProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const routes = [
    {
      value: "product",
      icon: "product",
      title: t("home:chat.knownProduct"),
      hint: t("home:chat.productHint"),
    },
    {
      value: "need",
      icon: "chat",
      title: t("home:chat.describeNeed"),
      hint: t("home:chat.needHint"),
    },
  ] as const

  if (path) {
    const [question, hint] = prompts[path]
    return (
      <ScrollArea className={styles.start}>
        <div className={styles.thread}>
          {path !== "offer" && (
            <p className={styles.selection}>
              {path === "product" ? routes[0].title : routes[1].title}
            </p>
          )}
          <AgentMessage className={styles.reply} role="status">
            <MessageBubble>
              <p className={styles.question}>{t(question)}</p>
              <p className={styles.hint}>{t(hint)}</p>
            </MessageBubble>
          </AgentMessage>
        </div>
      </ScrollArea>
    )
  }

  return (
    <ScrollArea className={styles.start}>
      <div className={styles.welcome}>
        <img className={styles.avatar} src={`/brand/agent-${theme}.svg`} alt="" />
        <p className={styles.greeting}>{t("home:chat.greeting")}</p>
        <p className={styles.intro}>{t("home:chat.intro")}</p>
        <div className={styles.paths}>
          {routes.map(({ value, icon, title, hint }) => (
            <Button
              key={value}
              variant="ghost"
              className={styles.path}
              onClick={() => onSelect(value)}
              aria-label={title}
            >
              <span className={styles.row}>
                <Icon name={icon} />
                <span className={styles.text}>
                  <strong>{title}</strong>
                  <span>{hint}</span>
                </span>
                <span className={styles.arrow}>
                  <Icon name="up" size="sm" />
                </span>
              </span>
            </Button>
          ))}
        </div>
      </div>
    </ScrollArea>
  )
}
