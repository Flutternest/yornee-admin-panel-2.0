import { Outlet, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Trophy,
  Images,
  ImageIcon,
  ShoppingBag,
  Menu,
  LogOut,
  CalendarDays,
  Tag,
  Star,
  KeyRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";

interface NavItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
  end?: boolean;
  onClick?: () => void;
}

const registrationNavItems: NavItemProps[] = [
  { to: "/admin/events", icon: CalendarDays, label: "Events" },
  { to: "/admin/registrations", icon: Users, label: "Registrations" },
  { to: "/admin/participants", icon: Users, label: "Participants" },
  { to: "/admin/categories", icon: Trophy, label: "Race Categories" },
  { to: "/admin/promo-codes", icon: Tag, label: "Promo Codes" },
];

const contentNavItems: NavItemProps[] = [
  { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/admin/home-carousel", icon: Images, label: "Home Carousel" },
  { to: "/admin/about-carousel", icon: ImageIcon, label: "About Carousel" },
  { to: "/admin/products", icon: ShoppingBag, label: "Products" },
  { to: "/admin/sponsors", icon: Star, label: "Sponsors" },
];

const accountNavItems: NavItemProps[] = [
  { to: "/admin/change-password", icon: KeyRound, label: "Change Password" },
];

function SidebarNavItem({ to, icon: Icon, label, end, onClick }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150",
          isActive
            ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </NavLink>
  );
}

function SidebarContent({ onNavClick }: { onNavClick?: () => void }) {
  return (
    <div className="flex flex-col h-full bg-[hsl(var(--sidebar-background))]">
      {/* Brand header */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-[hsl(var(--sidebar-border))]">
        <img
          src="/mykm_logo.webp"
          alt="My KM logo"
          className="h-10 w-10 rounded-lg object-cover shadow-sm"
        />
        <div>
          <p className="text-sm font-bold text-white leading-none">My KM</p>
          <p className="text-xs text-[hsl(var(--sidebar-foreground))] mt-0.5 opacity-70">Admin Panel</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {/* Registrations group — higher priority */}
        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--sidebar-foreground))] opacity-50 select-none">
            Registrations
          </p>
          <div className="space-y-0.5">
            {registrationNavItems.map((item) => (
              <SidebarNavItem key={item.to} {...item} onClick={onNavClick} />
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-[hsl(var(--sidebar-border))] opacity-60" />

        {/* Web Content group */}
        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--sidebar-foreground))] opacity-50 select-none">
            Web Content
          </p>
          <div className="space-y-0.5">
            {contentNavItems.map((item) => (
              <SidebarNavItem key={item.to} {...item} onClick={onNavClick} />
            ))}
          </div>
        </div>

        <div className="border-t border-[hsl(var(--sidebar-border))] opacity-60" />

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--sidebar-foreground))] opacity-50 select-none">
            Account
          </p>
          <div className="space-y-0.5">
            {accountNavItems.map((item) => (
              <SidebarNavItem key={item.to} {...item} onClick={onNavClick} />
            ))}
          </div>
        </div>
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-[hsl(var(--sidebar-border))]">
        <p className="text-[11px] text-[hsl(var(--sidebar-foreground))] opacity-40 text-center">
          © {new Date().getFullYear()} My KM
        </p>
      </div>
    </div>
  );
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const location = useLocation();
  const { signOut, user } = useAuth();

  const allItems = [...registrationNavItems, ...contentNavItems, ...accountNavItems];
  const current = allItems.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to)
  );

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 h-14 px-4 md:px-6 bg-card border-b border-border shadow-sm">
      {/* Mobile hamburger */}
      <button
        className="md:hidden flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Page title */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {current && <current.icon className="h-4 w-4 text-primary shrink-0" />}
        <h1 className="text-sm font-semibold text-foreground truncate">
          {current?.label ?? "Admin"}
        </h1>
      </div>

      {/* Signed-in user + sign out */}
      <div className="flex items-center gap-2 shrink-0">
        {user?.email && (
          <span className="hidden sm:block text-xs text-muted-foreground truncate max-w-[160px]">
            {user.email}
          </span>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
          asChild
          title="Change password"
        >
          <NavLink to="/admin/change-password">
            <KeyRound className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Change Password</span>
          </NavLink>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={signOut}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline text-xs">Sign out</span>
        </Button>
      </div>
    </header>
  );
}

const AdminLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 shrink-0 sticky top-0 h-screen border-r border-[hsl(var(--sidebar-border))]">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar — Sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-60 border-r border-[hsl(var(--sidebar-border))]">
          <SidebarContent onNavClick={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-auto">
          <div className="p-4 md:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
