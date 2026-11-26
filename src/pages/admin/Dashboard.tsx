import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Shield, Users, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, QueryState } from "@/components/admin/PageHeader";
import { getDashboardStats } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";

const statCards = [
  { key: "totalUsers" as const, label: "Total users", icon: Users, href: "/admin/users" },
  { key: "totalTrips" as const, label: "Total groups", icon: MapPin, href: "/admin/trips" },
  { key: "totalAdmins" as const, label: "Admin users", icon: Shield, href: "/admin/users" },
];

const Dashboard = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "dashboard-stats"],
    queryFn: getDashboardStats,
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load dashboard stats." : null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Overview of your Yornee admin panel"
      />

      <QueryState loading={isLoading} error={errorMessage}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {statCards.map((card) => (
            <Link key={card.key} to={card.href}>
              <Card className="border border-border bg-card shadow-panel dark:shadow-none hover:border-primary/30 transition-colors h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {card.label}
                    </CardTitle>
                    <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-accent text-accent-foreground">
                      <card.icon className="h-4 w-4" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-foreground">
                    {data?.[card.key]?.toLocaleString() ?? "—"}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </QueryState>
    </div>
  );
};

export default Dashboard;
