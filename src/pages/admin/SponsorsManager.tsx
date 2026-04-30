import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";

interface SponsorForm {
  name: string;
  logo_url: string;
  website_url: string;
  sort_order: number;
  is_active: boolean;
}

const emptyForm: SponsorForm = {
  name: "",
  logo_url: "",
  website_url: "",
  sort_order: 0,
  is_active: true,
};

const SponsorsManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SponsorForm>(emptyForm);

  const { data: sponsors, isLoading } = useQuery({
    queryKey: ["sponsors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sponsors")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: SponsorForm & { id?: string }) => {
      if (data.id) {
        const { id, ...rest } = data;
        const { error } = await supabase.from("sponsors").update(rest).eq("id", id);
        if (error) throw error;
      } else {
        const { id, ...rest } = data;
        const { error } = await supabase.from("sponsors").insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success("Sponsor saved!");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sponsors").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
      toast.success("Sponsor deleted!");
    },
    onError: (e) => toast.error(e.message),
  });

  const openEdit = (sponsor: any) => {
    setEditingId(sponsor.id);
    setForm({
      name: sponsor.name,
      logo_url: sponsor.logo_url,
      website_url: sponsor.website_url || "",
      sort_order: sponsor.sort_order,
      is_active: sponsor.is_active,
    });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-foreground">Sponsors</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" />
              Add Sponsor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Sponsor" : "Add Sponsor"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Sponsor name"
                />
              </div>
              <div>
                <Label>Logo</Label>
                <ImageUpload
                  value={form.logo_url}
                  onChange={(url) => setForm({ ...form, logo_url: url })}
                  folder="sponsors"
                />
              </div>
              <div>
                <Label>Website URL (optional)</Label>
                <Input
                  value={form.website_url}
                  onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>
              <div>
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_active}
                  onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                />
                <Label>Active (visible on website)</Label>
              </div>
              <Button
                className="w-full"
                onClick={() => saveMutation.mutate({ ...form, id: editingId ?? undefined })}
                disabled={saveMutation.isPending || !form.name || !form.logo_url}
              >
                {saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sponsors?.map((sponsor) => (
            <Card key={sponsor.id} className={!sponsor.is_active ? "opacity-50" : ""}>
              <CardContent className="p-4">
                <div className="h-24 flex items-center justify-center bg-muted rounded-lg mb-3">
                  <img
                    src={sponsor.logo_url}
                    alt={sponsor.name}
                    className="max-h-20 max-w-full object-contain"
                  />
                </div>
                <p className="text-sm font-medium text-foreground truncate">{sponsor.name}</p>
                {sponsor.website_url && (
                  <a
                    href={sponsor.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary mt-0.5 truncate"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    {sponsor.website_url}
                  </a>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Order: {sponsor.sort_order} · {sponsor.is_active ? "Active" : "Inactive"}
                </p>
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" onClick={() => openEdit(sponsor)}>
                    <Pencil className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate(sponsor.id)}>
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {sponsors?.length === 0 && (
            <p className="text-muted-foreground col-span-full">No sponsors yet. Add one!</p>
          )}
        </div>
      )}
    </div>
  );
};

export default SponsorsManager;
