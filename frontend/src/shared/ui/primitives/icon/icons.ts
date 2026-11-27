import {
  ArrowUpRight,
  CircleCheck,
  House,
  Inbox,
  LoaderCircle,
  type LucideProps,
  MessageSquare,
  Moon,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sun,
  TriangleAlert,
} from "lucide-react"
import type { ComponentType } from "react"

export const ICONS = {
  alert: TriangleAlert,
  chat: MessageSquare,
  external: ArrowUpRight,
  product: Package,
  send: Send,
  "new-chat": Plus,
  success: CircleCheck,
  empty: Inbox,
  home: House,
  loader: LoaderCircle,
  refresh: RefreshCw,
  retry: RotateCcw,
  "theme-light": Sun,
  "theme-dark": Moon,
} as const satisfies Record<string, ComponentType<LucideProps>>

export type IconName = keyof typeof ICONS
