import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Images, ShoppingBag, Trophy, Users } from "lucide-react";

const Dashboard = () => {
  const { data: photoCount } = useQuery({
    queryKey: ["photoCount"],
    queryFn: async () => {
      const { count } = await supabase.from("event_photos").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const { data: productCount } = useQuery({
    queryKey: ["productCount"],
    queryFn: async () => {
      const { count } = await supabase.from("products").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const { data: categoryCount } = useQuery({
    queryKey: ["categoryCount"],
    queryFn: async () => {
      const { count } = await supabase.from("race_categories").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const { data: registrationCount } = useQuery({
    queryKey: ["registrationCount"],
    queryFn: async () => {
      const { count } = await supabase.from("registrations").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const stats = [
    { label: "Event Photos", value: photoCount, icon: Images, color: "text-primary" },
    { label: "Products", value: productCount, icon: ShoppingBag, color: "text-secondary" },
    { label: "Race Categories", value: categoryCount, icon: Trophy, color: "text-primary" },
    { label: "Registrations", value: registrationCount, icon: Users, color: "text-secondary" },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold text-foreground mb-8">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stat.value ?? "—"}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
