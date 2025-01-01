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
import { Plus, Pencil, Trash2 } from "lucide-react";

interface CarouselManagerProps {
  pageScope: string;
  title: string;
}

interface PhotoForm {
  image_url: string;
  caption_fr: string;
  caption_en: string;
  credit: string;
  sort_order: number;
  is_active: boolean;
}

const emptyForm: PhotoForm = { image_url: "", caption_fr: "", caption_en: "", credit: "", sort_order: 0, is_active: true };

const CarouselManager = ({ pageScope, title }: CarouselManagerProps) => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PhotoForm>(emptyForm);

  const { data: photos, isLoading } = useQuery({
    queryKey: ["event_photos", pageScope],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_photos")
        .select("*")
        .eq("page_scope", pageScope)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: PhotoForm & { id?: string }) => {
      if (data.id) {
        const { error } = await supabase.from("event_photos").update({ ...data, page_scope: pageScope }).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("event_photos").insert({ ...data, page_scope: pageScope });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event_photos", pageScope] });
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success("Photo saved!");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("event_photos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event_photos", pageScope] });
      toast.success("Photo deleted!");
    },
    onError: (e) => toast.error(e.message),
  });

  const openEdit = (photo: any) => {
    setEditingId(photo.id);
    setForm({ image_url: photo.image_url, caption_fr: photo.caption_fr || "", caption_en: photo.caption_en || "", credit: photo.credit || "", sort_order: photo.sort_order, is_active: photo.is_active });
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
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add Photo</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Photo" : "Add Photo"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div><Label>Image URL</Label><Input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
              <div><Label>Caption (FR)</Label><Input value={form.caption_fr} onChange={(e) => setForm({ ...form, caption_fr: e.target.value })} /></div>
              <div><Label>Caption (EN)</Label><Input value={form.caption_en} onChange={(e) => setForm({ ...form, caption_en: e.target.value })} /></div>
              <div><Label>Credit</Label><Input value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value })} /></div>
              <div><Label>Sort Order</Label><Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} /></div>
              <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /><Label>Active</Label></div>
              <Button className="w-full" onClick={() => saveMutation.mutate({ ...form, id: editingId ?? undefined })} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos?.map((photo) => (
            <Card key={photo.id} className={!photo.is_active ? "opacity-50" : ""}>
              <CardContent className="p-4">
                <img src={photo.image_url} alt={photo.caption_en || ""} className="w-full h-40 object-cover rounded-lg mb-3" />
                <p className="text-sm font-medium text-foreground truncate">{photo.caption_en || photo.caption_fr || "No caption"}</p>
                {photo.credit && <p className="text-xs text-muted-foreground">📷 {photo.credit}</p>}
                <p className="text-xs text-muted-foreground">Order: {photo.sort_order} · {photo.is_active ? "Active" : "Inactive"}</p>
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" onClick={() => openEdit(photo)}><Pencil className="h-3 w-3 mr-1" />Edit</Button>
                  <Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate(photo.id)}><Trash2 className="h-3 w-3 mr-1" />Delete</Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {photos?.length === 0 && <p className="text-muted-foreground col-span-full">No photos yet. Add one!</p>}
        </div>
      )}
    </div>
  );
};

export default CarouselManager;
