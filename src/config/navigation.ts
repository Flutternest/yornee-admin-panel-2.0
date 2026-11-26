import { KeyRound, LayoutDashboard, MapPin, Ticket, Users, Code2, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  end?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigationGroups: NavGroup[] = [
  {
    label: "Main",
    items: [
      { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
      { to: "/admin/users", icon: Users, label: "Users" },
      { to: "/admin/trips", icon: MapPin, label: "Groups" },
      { to: "/admin/bookings", icon: Ticket, label: "Bookings" },
      { to: "/admin/api-explorer", icon: Code2, label: "API Data" },
    ],
  },
  {
    label: "Account",
    items: [{ to: "/admin/change-password", icon: KeyRound, label: "Change Password" }],
  },
];

export const allNavItems = navigationGroups.flatMap((group) => group.items);
