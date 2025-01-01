import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";

interface CategoryForm {
  name_fr: string; name_en: string; description_fr: string; description_en: string;
  max_participants: string; registration_fee: string; is_active: boolean;
}

const emptyForm: CategoryForm = { name_fr: "", name_en: "", description_fr: "", description_en: "", max_participants: "", registration_fee: "0", is_active: true };

const CategoriesManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);

  const { data: categories, isLoading } = useQuery({
    queryKey: ["race_categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("race_categories").select("*").order("name_en");
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: any = {
        name_fr: form.name_fr, name_en: form.name_en,
        description_fr: form.description_fr || null, description_en: form.description_en || null,
        max_participants: form.max_participants ? parseInt(form.max_participants) : null,
        registration_fee: form.registration_fee ? parseFloat(form.registration_fee) : 0,
        is_active: form.is_active,
      };
      if (editingId) {
        const { error } = await supabase.from("race_categories").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("race_categories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["race_categories"] });
      setDialogOpen(false); setEditingId(null); setForm(emptyForm);
      toast.success("Category saved!");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("race_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["race_categories"] }); toast.success("Category deleted!"); },
    onError: (e) => toast.error(e.message),
  });

  const openEdit = (c: any) => {
    setEditingId(c.id);
    setForm({ name_fr: c.name_fr, name_en: c.name_en, description_fr: c.description_fr || "", description_en: c.description_en || "", max_participants: c.max_participants?.toString() || "", registration_fee: c.registration_fee?.toString() || "0", is_active: c.is_active });
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-foreground">Race Categories</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingId(null); setForm(emptyForm); }}><Plus className="h-4 w-4 mr-2" />Add Category</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingId ? "Edit Category" : "Add Category"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Name (FR)</Label><Input value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} /></div>
                <div><Label>Name (EN)</Label><Input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></div>
              </div>
              <div><Label>Description (FR)</Label><Textarea value={form.description_fr} onChange={(e) => setForm({ ...form, description_fr: e.target.value })} /></div>
              <div><Label>Description (EN)</Label><Textarea value={form.description_en} onChange={(e) => setForm({ ...form, description_en: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Max Participants</Label><Input type="number" value={form.max_participants} onChange={(e) => setForm({ ...form, max_participants: e.target.value })} /></div>
                <div><Label>Registration Fee (CHF)</Label><Input type="number" step="0.01" value={form.registration_fee} onChange={(e) => setForm({ ...form, registration_fee: e.target.value })} /></div>
              </div>
              <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /><Label>Active</Label></div>
              <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <p className="text-muted-foreground">Loading...</p> : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (FR)</TableHead>
                <TableHead>Max Participants</TableHead>
                <TableHead>Fee (CHF)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories?.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name_en}</TableCell>
                  <TableCell>{c.name_fr}</TableCell>
                  <TableCell>{c.max_participants ?? "—"}</TableCell>
                  <TableCell>{(c as any).registration_fee ?? 0}</TableCell>
                  <TableCell><span className={`text-xs px-2 py-1 rounded-full ${c.is_active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>{c.is_active ? "Active" : "Inactive"}</span></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(c)}><Pencil className="h-3 w-3" /></Button>
                      <Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate(c.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {categories?.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No categories yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default CategoriesManager;
