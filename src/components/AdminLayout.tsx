import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, LogOut, KeyRound, MapPin, Ticket } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { YorneeLogo } from "@/components/YorneeLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { allNavItems, navigationGroups } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";

interface NavItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
  end?: boolean;
  onClick?: () => void;
}

function SidebarNavItem({ to, icon: Icon, label, end, onClick }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
          isActive
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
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
    <div className="flex flex-col h-full bg-card dark:bg-background border-r border-border">
      <div className="px-5 py-6 border-b border-border">
        <YorneeLogo className="items-start !gap-1" />
      </div>

      <nav className="flex-1 px-3 py-5 space-y-5 overflow-y-auto">
        {navigationGroups.map((group, index) => (
          <div key={group.label}>
            {index > 0 && <div className="border-t border-border mb-5" />}
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70 select-none">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <SidebarNavItem key={item.to} {...item} onClick={onNavClick} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-border">
        <p className="text-[11px] text-muted-foreground/70 text-center">
          © {new Date().getFullYear()} Yornee
        </p>
      </div>
    </div>
  );
}

function getPageTitle(pathname: string) {
  if (/^\/admin\/bookings\/(flight|hotel)\//.test(pathname)) {
    return { icon: Ticket, label: "Booking" };
  }
  if (/^\/admin\/trips\/[^/]+\/ai-responses\//.test(pathname)) {
    return { icon: MapPin, label: "AI Response" };
  }
  const tripMatch = pathname.match(/^\/admin\/trips\/[^/]+(?:\/([^/]+))?$/);
  if (tripMatch) {
    const segment = tripMatch[1];
    const labels: Record<string, string> = {
      messages: "Messages",
      itinerary: "Itinerary",
      expenses: "Expenses",
      travel: "Travel",
      bookings: "Group bookings",
    };
    return { icon: MapPin, label: segment ? labels[segment] ?? "Group" : "Group" };
  }

  const current = allNavItems.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );

  return current ? { icon: current.icon, label: current.label } : { label: "Admin" };
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, user } = useAuth();

  const page = getPageTitle(location.pathname);
  const PageIcon = "icon" in page ? page.icon : undefined;

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 h-14 px-4 md:px-6 bg-card dark:bg-background/95 dark:backdrop-blur-sm border-b border-border">
      <button
        className="md:hidden flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2 min-w-0 flex-1">
        {PageIcon && (
          <PageIcon className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
        <h1 className="text-sm font-semibold text-foreground truncate">
          {page.label}
        </h1>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {user?.email && (
          <span className="hidden sm:block text-xs text-muted-foreground truncate max-w-[160px] mr-1">
            {user.email}
          </span>
        )}
        <ThemeToggle />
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
          onClick={async () => {
            await signOut();
            navigate("/login");
          }}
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
    <div className="flex min-h-screen bg-app-page">
      <aside className="hidden md:flex md:flex-col md:w-60 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-60 border-0">
          <SidebarContent onNavClick={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex flex-col flex-1 min-w-0">
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-auto bg-app-page">
          <div className="p-4 md:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
