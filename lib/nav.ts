import {
  Briefcase,
  CreditCard,
  LayoutDashboard,
  Package,
  Plane,
  Settings,
  Tag,
  UserRound,
  Users,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries";

const MONEY_ROLES = ["owner", "admin"] as const;

export type NavKey = keyof Dictionary["nav"];

export interface NavItem {
  key: NavKey;
  /** Path after the locale segment. */
  path: string;
  icon: LucideIcon;
  /** Roles that may see the item. Omitted = every role. */
  roles?: readonly string[];
  /** Flip to true when the page ships. Items that aren't built yet stay hidden. */
  available: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "dashboard", path: "/dashboard", icon: LayoutDashboard, available: true },
  { key: "shipments", path: "/shipments", icon: Package, available: false },
  { key: "flights", path: "/flights", icon: Plane, available: false },
  { key: "customers", path: "/customers", icon: Users, available: false },
  { key: "travelers", path: "/travelers", icon: Briefcase, available: false },
  { key: "pricing", path: "/pricing", icon: Tag, roles: MONEY_ROLES, available: false },
  { key: "payments", path: "/payments", icon: CreditCard, roles: MONEY_ROLES, available: false },
  { key: "reports", path: "/reports", icon: BarChart3, roles: MONEY_ROLES, available: false },
  { key: "team", path: "/team", icon: UserRound, roles: MONEY_ROLES, available: true },
  { key: "settings", path: "/settings", icon: Settings, roles: MONEY_ROLES, available: true },
];

/** The items this role should see. The backend still enforces access; this only keeps the menu honest. */
export function navFor(role: string): NavItem[] {
  return NAV_ITEMS.filter((i) => i.available && (!i.roles || i.roles.includes(role)));
}
