import {
  Layers,
  Luggage,
  PlaneTakeoff,
  Briefcase,
  CreditCard,
  LayoutDashboard,
  Package,
  Plane,
  Settings,
  Tag,
  Ticket as TicketIcon,
  UserRound,
  Users,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries";

const ADMIN_ROLES = ["owner", "admin"] as const;
const STAFF_ROLES = ["owner", "admin", "editor"] as const;
const ALL_ROLES = [...STAFF_ROLES, "customer"] as const;

export type NavKey = keyof Dictionary["nav"];

export interface NavItem {
  key: NavKey;
  /** Path after the locale segment. */
  path: string;
  icon: LucideIcon;
  /** Roles that may see the item. */
  roles: readonly string[];
  /** Flip to true when the page ships. Items that aren't built yet stay hidden. */
  available: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    key: "dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    roles: STAFF_ROLES,
    available: true,
  },
  { key: "shipments", path: "/shipments", icon: Package, roles: ALL_ROLES, available: false },
  { key: "flights", path: "/flights", icon: Plane, roles: STAFF_ROLES, available: true },
  { key: "tickets", path: "/tickets", icon: TicketIcon, roles: STAFF_ROLES, available: true },
  { key: "customers", path: "/customers", icon: Users, roles: STAFF_ROLES, available: true },
  { key: "travelers", path: "/travelers", icon: Briefcase, roles: STAFF_ROLES, available: true },
  { key: "categories", path: "/categories", icon: Layers, roles: STAFF_ROLES, available: true },
  { key: "airlines", path: "/airlines", icon: PlaneTakeoff, roles: STAFF_ROLES, available: true },
  {
    key: "baggageTypes",
    path: "/baggage-types",
    icon: Luggage,
    roles: STAFF_ROLES,
    available: true,
  },
  { key: "pricing", path: "/pricing", icon: Tag, roles: ADMIN_ROLES, available: false },
  { key: "payments", path: "/payments", icon: CreditCard, roles: ADMIN_ROLES, available: false },
  { key: "reports", path: "/reports", icon: BarChart3, roles: ADMIN_ROLES, available: false },
  { key: "team", path: "/team", icon: UserRound, roles: ADMIN_ROLES, available: true },
  { key: "settings", path: "/settings", icon: Settings, roles: ADMIN_ROLES, available: true },
];

/** The items this role should see. The backend still enforces access; this only keeps the menu honest. */
export function navFor(role: string): NavItem[] {
  return NAV_ITEMS.filter((i) => i.available && i.roles.includes(role));
}
