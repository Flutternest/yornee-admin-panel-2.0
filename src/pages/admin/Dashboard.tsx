import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Images, ShoppingBag, Trophy, Users, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const stats = [
  {
    label: "Registrations",
    icon: Users,
    to: "/admin/registrations",
    queryKey: "registrationCount",
    table: "registrations" as const,
    accent: "text-primary bg-primary/10",
    priority: true,
  },
  {
    label: "Race Categories",
    icon: Trophy,
    to: "/admin/categories",
    queryKey: "categoryCount",
    table: "race_categories" as const,
    accent: "text-primary bg-primary/10",
  },
  {
    label: "Products",
    icon: ShoppingBag,
    to: "/admin/products",
    queryKey: "productCount",
    table: "products" as const,
    accent: "text-secondary bg-secondary/10",
  },
  {
    label: "Event Photos",
    icon: Images,
    to: "/admin/home-carousel",
    queryKey: "photoCount",
    table: "event_photos" as const,
    accent: "text-secondary bg-secondary/10",
  },
];

function StatCard({
  label,
  icon: Icon,
  to,
  count,
  accent,
}: {
  label: string;
  icon: React.ElementType;
  to: string;
  count: number | undefined;
  accent: string;
}) {
  return (
    <Link to={to} className="block group">
      <Card className="border border-border shadow-card hover:shadow-card-hover transition-shadow duration-200">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className={cn("flex items-center justify-center h-10 w-10 rounded-xl", accent)}>
              <Icon className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
          </div>
          <p className="text-3xl font-bold text-foreground tabular-nums">
            {count ?? <span className="text-muted-foreground">—</span>}
          </p>
          <p className="text-sm text-muted-foreground mt-1">{label}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

const Dashboard = () => {
  const queries = stats.map((s) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useQuery({
      queryKey: [s.queryKey],
      queryFn: async () => {
        const { count } = await supabase
          .from(s.table)
          .select("*", { count: "exact", head: true });
        return count ?? 0;
      },
    })
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Overview of your marathon platform</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, i) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            icon={stat.icon}
            to={stat.to}
            count={queries[i].data}
            accent={stat.accent}
          />
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
