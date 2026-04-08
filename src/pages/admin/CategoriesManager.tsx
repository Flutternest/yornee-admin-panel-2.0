import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_SIZE = 20;

interface CategoryForm {
  name_fr: string;
  name_en: string;
  description_fr: string;
  description_en: string;
  max_participants: string;
  registration_fee: string;
  is_active: boolean;
  event_id: string;
}

const emptyForm: CategoryForm = {
  name_fr: "",
  name_en: "",
  description_fr: "",
  description_en: "",
  max_participants: "",
  registration_fee: "0",
  is_active: true,
  event_id: "",
};

const CategoriesManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [page, setPage] = useState(0);

  // Total count for pagination label
  const { data: totalCount } = useQuery({
    queryKey: ["race_categories_count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("race_categories")
        .select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: categories, isLoading } = useQuery({
    queryKey: ["race_categories", page],
    queryFn: async () => {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error } = await supabase
        .from("race_categories")
        .select("*, events(name_en, name_fr)")
        .order("name_en")
        .range(from, to);
      if (error) throw error;
      return data;
    },
  });

  const { data: events } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, name_en, name_fr")
        .order("event_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.event_id) throw new Error("Please select an event.");
      if (!form.name_fr.trim() || !form.name_en.trim()) throw new Error("Both names are required.");

      const payload = {
        name_fr: form.name_fr.trim(),
        name_en: form.name_en.trim(),
        description_fr: form.description_fr || null,
        description_en: form.description_en || null,
        max_participants: form.max_participants ? parseInt(form.max_participants) : null,
        registration_fee: form.registration_fee ? parseFloat(form.registration_fee) : 0,
        is_active: form.is_active,
        event_id: form.event_id,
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
      queryClient.invalidateQueries({ queryKey: ["race_categories_count"] });
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success("Category saved!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("race_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["race_categories"] });
      queryClient.invalidateQueries({ queryKey: ["race_categories_count"] });
      toast.success("Category deleted!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (c: NonNullable<typeof categories>[number]) => {
    setEditingId(c.id);
    setForm({
      name_fr: c.name_fr,
      name_en: c.name_en,
      description_fr: c.description_fr || "",
      description_en: c.description_en || "",
      max_participants: c.max_participants?.toString() || "",
      registration_fee: c.registration_fee?.toString() || "0",
      is_active: c.is_active,
      event_id: c.event_id,
    });
    setDialogOpen(true);
  };

  const total = totalCount ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Race Categories</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total} categor{total !== 1 ? "ies" : "y"}
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Category" : "Add Category"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-1">
              {/* Event selector */}
              <div className="space-y-1.5">
                <Label>Event <span className="text-destructive">*</span></Label>
                <Select
                  value={form.event_id}
                  onValueChange={(v) => setForm({ ...form, event_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events?.map((ev) => (
                      <SelectItem key={ev.id} value={ev.id}>
                        {ev.name_en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Name (FR) <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name_fr}
                    onChange={(e) => setForm({ ...form, name_fr: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Name (EN) <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name_en}
                    onChange={(e) => setForm({ ...form, name_en: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description (FR)</Label>
                <Textarea
                  value={form.description_fr}
                  onChange={(e) => setForm({ ...form, description_fr: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (EN)</Label>
                <Textarea
                  value={form.description_en}
                  onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Max Participants</Label>
                  <Input
                    type="number"
                    value={form.max_participants}
                    onChange={(e) => setForm({ ...form, max_participants: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Registration Fee (CHF)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.registration_fee}
                    onChange={(e) => setForm({ ...form, registration_fee: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_active}
                  onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                />
                <Label>Active</Label>
              </div>

              <Button
                className="w-full"
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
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
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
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
                  <TableCell className="text-sm text-muted-foreground">
                    {(c as any).events?.name_en ?? "—"}
                  </TableCell>
                  <TableCell className="font-medium">{c.name_en}</TableCell>
                  <TableCell>{c.name_fr}</TableCell>
                  <TableCell>{c.max_participants ?? "—"}</TableCell>
                  <TableCell>{c.registration_fee ?? 0}</TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        c.is_active
                          ? "bg-accent text-accent-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.is_active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(c)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteMutation.mutate(c.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {categories?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                    No categories yet. Create an event first, then add categories to it.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Pagination footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
            <p className="text-xs text-muted-foreground">
              Page {page + 1} of {Math.max(totalPages, 1)}
              <span className="hidden sm:inline">
                {" "}· showing {total === 0 ? 0 : page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
              </span>
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i).map((i) => (
                <Button
                  key={i}
                  variant={i === page ? "default" : "outline"}
                  size="sm"
                  className="h-8 w-8 p-0 text-xs sm:flex items-center justify-center"
                  onClick={() => setPage(i)}
                >
                  {i + 1}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoriesManager;

interface CategoryForm {
  name_fr: string;
  name_en: string;
  description_fr: string;
  description_en: string;
  max_participants: string;
  registration_fee: string;
  is_active: boolean;
  event_id: string;
}

const emptyForm: CategoryForm = {
  name_fr: "",
  name_en: "",
  description_fr: "",
  description_en: "",
  max_participants: "",
  registration_fee: "0",
  is_active: true,
  event_id: "",
};

const CategoriesManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);

  const { data: categories, isLoading } = useQuery({
    queryKey: ["race_categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("race_categories")
        .select("*, events(name_en, name_fr)")
        .order("name_en");
      if (error) throw error;
      return data;
    },
  });

  const { data: events } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, name_en, name_fr")
        .order("event_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.event_id) throw new Error("Please select an event.");
      if (!form.name_fr.trim() || !form.name_en.trim()) throw new Error("Both names are required.");

      const payload = {
        name_fr: form.name_fr.trim(),
        name_en: form.name_en.trim(),
        description_fr: form.description_fr || null,
        description_en: form.description_en || null,
        max_participants: form.max_participants ? parseInt(form.max_participants) : null,
        registration_fee: form.registration_fee ? parseFloat(form.registration_fee) : 0,
        is_active: form.is_active,
        event_id: form.event_id,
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
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success("Category saved!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("race_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["race_categories"] });
      toast.success("Category deleted!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (c: NonNullable<typeof categories>[number]) => {
    setEditingId(c.id);
    setForm({
      name_fr: c.name_fr,
      name_en: c.name_en,
      description_fr: c.description_fr || "",
      description_en: c.description_en || "",
      max_participants: c.max_participants?.toString() || "",
      registration_fee: c.registration_fee?.toString() || "0",
      is_active: c.is_active,
      event_id: c.event_id,
    });
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-foreground">Race Categories</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Category" : "Add Category"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-1">
              {/* Event selector */}
              <div className="space-y-1.5">
                <Label>Event <span className="text-destructive">*</span></Label>
                <Select
                  value={form.event_id}
                  onValueChange={(v) => setForm({ ...form, event_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events?.map((ev) => (
                      <SelectItem key={ev.id} value={ev.id}>
                        {ev.name_en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Name (FR) <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name_fr}
                    onChange={(e) => setForm({ ...form, name_fr: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Name (EN) <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name_en}
                    onChange={(e) => setForm({ ...form, name_en: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description (FR)</Label>
                <Textarea
                  value={form.description_fr}
                  onChange={(e) => setForm({ ...form, description_fr: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (EN)</Label>
                <Textarea
                  value={form.description_en}
                  onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Max Participants</Label>
                  <Input
                    type="number"
                    value={form.max_participants}
                    onChange={(e) => setForm({ ...form, max_participants: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Registration Fee (CHF)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.registration_fee}
                    onChange={(e) => setForm({ ...form, registration_fee: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_active}
                  onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                />
                <Label>Active</Label>
              </div>

              <Button
                className="w-full"
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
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
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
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
                  <TableCell className="text-sm text-muted-foreground">
                    {(c as any).events?.name_en ?? "—"}
                  </TableCell>
                  <TableCell className="font-medium">{c.name_en}</TableCell>
                  <TableCell>{c.name_fr}</TableCell>
                  <TableCell>{c.max_participants ?? "—"}</TableCell>
                  <TableCell>{c.registration_fee ?? 0}</TableCell>
                  <TableCell>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        c.is_active
                          ? "bg-accent text-accent-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.is_active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(c)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteMutation.mutate(c.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {categories?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                    No categories yet. Create an event first, then add categories to it.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default CategoriesManager;
