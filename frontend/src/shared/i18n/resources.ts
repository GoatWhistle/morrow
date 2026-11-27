import type { Locale } from "./locale"
import enCommon from "./locales/en/common.json"
import enCompare from "./locales/en/compare.json"
import enErrors from "./locales/en/errors.json"
import enHealth from "./locales/en/health.json"
import enHome from "./locales/en/home.json"
import enManager from "./locales/en/manager.json"
import enStore from "./locales/en/store.json"
import enTiles from "./locales/en/tiles.json"
import ruCommon from "./locales/ru/common.json"
import ruCompare from "./locales/ru/compare.json"
import ruErrors from "./locales/ru/errors.json"
import ruHealth from "./locales/ru/health.json"
import ruHome from "./locales/ru/home.json"
import ruManager from "./locales/ru/manager.json"
import ruStore from "./locales/ru/store.json"
import ruTiles from "./locales/ru/tiles.json"

export const NAMESPACES = [
  "common",
  "errors",
  "compare",
  "health",
  "home",
  "manager",
  "store",
  "tiles",
] as const

export type Namespace = (typeof NAMESPACES)[number]

export const DEFAULT_NAMESPACE: Namespace = "common"

const en = {
  common: enCommon,
  errors: enErrors,
  compare: enCompare,
  health: enHealth,
  home: enHome,
  manager: enManager,
  store: enStore,
  tiles: enTiles,
}

const ru = {
  common: ruCommon,
  errors: ruErrors,
  compare: ruCompare,
  health: ruHealth,
  home: ruHome,
  manager: ruManager,
  store: ruStore,
  tiles: ruTiles,
}

export type Dictionary = typeof en

export const resources = { en, ru } satisfies Record<Locale, Record<Namespace, object>>
