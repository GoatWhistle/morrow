import { useId, useState } from "react"
import { useTranslation } from "@/shared/i18n"
import { Button, Icon } from "@/shared/ui"
import styles from "./campaigns.module.css"
import { ShopGlyph } from "./shop-glyph"
import { origin } from "./store-links.json"

const campaigns = [
  {
    key: "workspace",
    image: "/store/banners-1.webp",
    url: "/vkworkspace/",
    view: "224 53 350 247",
    shape: "M530 36 Q433 66 406 115 Q385 145 355 164 Q290 200 226 267 V305 H580 V36 Z",
  },
  {
    key: "desktop",
    image: "/store/banners-2.webp",
    url: "/advion/udalennyi-rabocii-stol-s-gpt/",
    view: "207 25 363 260",
    shape:
      "M337,42 L555,41 L544,130 L556,149 L550,206 L538,254 L524,279 L472,279 L450,251 L218,225 L218,212 L328,186 Z",
  },
  {
    key: "astra",
    image: "/store/banners-3.webp",
    url: "/specials/detail/astra-linux-dlya-kompanij-do-500-sotrudnikov/",
    view: "200 97 374 203",
    shape:
      "M212,300 L211,191 L240,156 L275,142 L308,137 L322,117 L352,112 L385,111 L395,121 L390,132 L557,134 L555,153 L540,205 L571,229 L571,300 Z",
  },
  {
    key: "backup",
    image: "/store/banners-4.webp",
    url: "/softline/rezervnoe-kopirovanie/",
    view: "262 111 312 166",
    shape:
      "M279,128 L368,124 L383,111 L437,111 L444,133 L471,134 L498,111 L574,111 L574,220 L484,217 L469,247 L398,232 L382,263 L295,265 Z",
  },
] as const

export function Campaigns() {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const current = campaigns[index] ?? campaigns[0]
  const clip = useId()
  const title = t(`store:campaign.${current.key}`)
  return (
    <section
      className={styles.campaign}
      data-offer={current.key}
      aria-label={t("store:campaign.title")}
    >
      {campaigns.map((campaign) => (
        <div
          key={campaign.key}
          className={styles.frame}
          data-store-motion=""
          data-offer={campaign.key}
          data-current={current.key === campaign.key}
          aria-hidden="true"
        >
          <svg
            className={styles.art}
            viewBox={campaign.view}
            preserveAspectRatio="xMaxYMax meet"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <clipPath id={`${clip}-${campaign.key}`}>
                <path d={campaign.shape} />
              </clipPath>
            </defs>
            <image
              href={campaign.image}
              width="574"
              height="300"
              clipPath={`url(#${clip}-${campaign.key})`}
            />
          </svg>
        </div>
      ))}
      <div className={styles.copy}>
        <div aria-live="polite" aria-atomic="true">
          <div key={current.key} className={styles.story} data-store-motion="">
            <p className={styles.headline}>{title}</p>
            <p className={styles.description}>{t(`store:campaign.summary.${current.key}`)}</p>
          </div>
        </div>
        <div className={styles.actions}>
          <a
            className={styles.visit}
            href={origin + current.url}
            aria-label={t("store:campaign.open", { title })}
            target="_blank"
            rel="noreferrer"
          >
            {t("store:campaign.explore")}
            <Icon name="external" size="sm" />
          </a>
          <div className={styles.controls}>
            <Button
              className={styles.step}
              variant="ghost"
              aria-label={t("store:campaign.previous")}
              onClick={() => setIndex((n) => (n + campaigns.length - 1) % campaigns.length)}
            >
              <ShopGlyph name="chevron-left" />
            </Button>
            <span className={styles.position} aria-hidden="true">
              {t("store:campaign.position", { index: index + 1, total: campaigns.length })}
            </span>
            <Button
              className={styles.step}
              variant="ghost"
              aria-label={t("store:campaign.next")}
              onClick={() => setIndex((n) => (n + 1) % campaigns.length)}
            >
              <span className={styles.forward}>
                <ShopGlyph name="chevron-left" />
              </span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
