import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Tag, ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_SIZE = 20;

interface PromoCodeForm {
  event_id: string;
  code: string;
  status: "draft" | "published";
  discount_type: "percentage" | "fixed";
  discount_value: string;
  max_uses: string;
  applicable_category_ids: string[]; // empty = all categories
}

const emptyForm = (): PromoCodeForm => ({
  event_id: "",
  code: "",
  status: "draft",
  discount_type: "percentage",
  discount_value: "",
  max_uses: "",
  applicable_category_ids: [],
});

const PromoCodesManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PromoCodeForm>(emptyForm());
  const [filterEventId, setFilterEventId] = useState<string>("all");
  const [page, setPage] = useState(0);

  // ── Queries ─────────────────────────────────────────────────────────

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

  // Categories for the event currently chosen in the form (for checkboxes)
  const { data: formCategories } = useQuery({
    queryKey: ["race_categories_for_promo", form.event_id],
    queryFn: async () => {
      if (!form.event_id) return [];
      const { data, error } = await supabase
        .from("race_categories")
        .select("id, name_en, name_fr")
        .eq("event_id", form.event_id)
        .eq("is_active", true)
        .order("name_en");
      if (error) throw error;
      return data;
    },
    enabled: !!form.event_id,
  });

  // Total count for pagination
  const { data: totalCount } = useQuery({
    queryKey: ["promo_codes_count", filterEventId],
    queryFn: async () => {
      let q = supabase.from("promo_codes").select("*", { count: "exact", head: true });
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    },
  });

  // Paginated promo codes
  const { data: promoCodes, isLoading } = useQuery({
    queryKey: ["promo_codes", filterEventId, page],
    queryFn: async () => {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let q = supabase
        .from("promo_codes")
        .select("*, events(name_en)")
        .order("created_at", { ascending: false })
        .range(from, to);
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  // ── Mutations ────────────────────────────────────────────────────────

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.event_id) throw new Error("Please select an event.");
      if (!form.code.trim()) throw new Error("Promo code is required.");
      const discVal = parseFloat(form.discount_value);
      if (isNaN(discVal) || discVal <= 0) throw new Error("Discount value must be a positive number.");
      if (form.discount_type === "percentage" && discVal > 100)
        throw new Error("Percentage discount cannot exceed 100.");

      const payload = {
        event_id: form.event_id,
        code: form.code.trim().toUpperCase(),
        status: form.status,
        discount_type: form.discount_type,
        discount_value: discVal,
        max_uses: form.max_uses ? parseInt(form.max_uses) : null,
        // Store null when all categories are selected (means "applies to all")
        applicable_category_ids:
          form.applicable_category_ids.length > 0 ? form.applicable_category_ids : null,
      };

      if (editingId) {
        const { error } = await supabase.from("promo_codes").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("promo_codes").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promo_codes"] });
      queryClient.invalidateQueries({ queryKey: ["promo_codes_count"] });
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm());
      toast.success("Promo code saved!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("promo_codes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promo_codes"] });
      queryClient.invalidateQueries({ queryKey: ["promo_codes_count"] });
      toast.success("Promo code deleted!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Helpers ──────────────────────────────────────────────────────────

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (pc: NonNullable<typeof promoCodes>[number]) => {
    setEditingId(pc.id);
    setForm({
      event_id: pc.event_id,
      code: pc.code,
      status: pc.status as "draft" | "published",
      discount_type: pc.discount_type as "percentage" | "fixed",
      discount_value: pc.discount_value.toString(),
      max_uses: pc.max_uses?.toString() ?? "",
      applicable_category_ids: (pc.applicable_category_ids as string[]) ?? [],
    });
    setDialogOpen(true);
  };

  const toggleCategory = (catId: string, checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      applicable_category_ids: checked
        ? [...prev.applicable_category_ids, catId]
        : prev.applicable_category_ids.filter((id) => id !== catId),
    }));
  };

  const handleEventChange = (eventId: string) => {
    setForm((prev) => ({ ...prev, event_id: eventId, applicable_category_ids: [] }));
  };

  const total = totalCount ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleFilterChange = (value: string) => {
    setFilterEventId(value);
    setPage(0);
  };

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Promo Codes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total} promo code{total !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Event filter */}
          <Select value={filterEventId} onValueChange={handleFilterChange}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Filter by event" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Events</SelectItem>
              {events?.map((ev) => (
                <SelectItem key={ev.id} value={ev.id}>
                  {ev.name_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Add / Edit dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4 mr-2" />
                Add Promo Code
              </Button>
            </DialogTrigger>

            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Promo Code" : "New Promo Code"}</DialogTitle>
              </DialogHeader>

              <div className="space-y-5 pt-1">
                {/* Event */}
                <div className="space-y-1.5">
                  <Label>Event <span className="text-destructive">*</span></Label>
                  <Select
                    value={form.event_id}
                    onValueChange={handleEventChange}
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

                {/* Code + Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Code <span className="text-destructive">*</span></Label>
                    <Input
                      placeholder="e.g. SUMMER20"
                      value={form.code}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                      }
                      className="uppercase"
                    />
                    <p className="text-[11px] text-muted-foreground">Automatically uppercased</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <div className="flex items-center gap-2 pt-2">
                      <Switch
                        id="promo-status"
                        checked={form.status === "published"}
                        onCheckedChange={(v) =>
                          setForm((prev) => ({ ...prev, status: v ? "published" : "draft" }))
                        }
                      />
                      <Label htmlFor="promo-status" className="cursor-pointer font-normal">
                        {form.status === "published" ? "Published" : "Draft"}
                      </Label>
                    </div>
                  </div>
                </div>

                {/* Discount type + value */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Discount Type <span className="text-destructive">*</span></Label>
                    <Select
                      value={form.discount_type}
                      onValueChange={(v) =>
                        setForm((prev) => ({
                          ...prev,
                          discount_type: v as "percentage" | "fixed",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage (%)</SelectItem>
                        <SelectItem value="fixed">Fixed amount (CHF)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>
                      Discount Value{" "}
                      <span className="text-muted-foreground font-normal text-xs">
                        {form.discount_type === "percentage" ? "(0–100 %)" : "(CHF)"}
                      </span>{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="number"
                      min="0.01"
                      max={form.discount_type === "percentage" ? "100" : undefined}
                      step={form.discount_type === "percentage" ? "1" : "0.01"}
                      value={form.discount_value}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, discount_value: e.target.value }))
                      }
                    />
                  </div>
                </div>

                {/* Max uses */}
                <div className="space-y-1.5">
                  <Label>Max Uses <span className="text-muted-foreground font-normal text-xs">(leave blank for unlimited)</span></Label>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Unlimited"
                    value={form.max_uses}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, max_uses: e.target.value }))
                    }
                  />
                </div>

                {/* Applicable categories */}
                <div className="space-y-2">
                  <Label>
                    Applicable Categories{" "}
                    <span className="text-muted-foreground font-normal text-xs">
                      (leave all unchecked to apply to every category)
                    </span>
                  </Label>

                  {!form.event_id ? (
                    <p className="text-xs text-muted-foreground italic">Select an event first to see its categories.</p>
                  ) : !formCategories || formCategories.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">No active categories found for this event.</p>
                  ) : (
                    <div className="rounded-md border border-border divide-y divide-border/60">
                      {formCategories.map((cat) => {
                        const isChecked = form.applicable_category_ids.includes(cat.id);
                        return (
                          <div
                            key={cat.id}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                          >
                            <Checkbox
                              id={`cat-${cat.id}`}
                              checked={isChecked}
                              onCheckedChange={(checked) =>
                                toggleCategory(cat.id, checked as boolean)
                              }
                            />
                            <label
                              htmlFor={`cat-${cat.id}`}
                              className="cursor-pointer text-sm text-foreground select-none flex-1"
                            >
                              {cat.name_en}
                              <span className="ml-2 text-xs text-muted-foreground">/ {cat.name_fr}</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {form.applicable_category_ids.length === 0 && form.event_id && (
                    <p className="text-xs text-muted-foreground">
                      No categories selected — this code applies to <strong>all</strong> categories of the event.
                    </p>
                  )}
                </div>

                <Button
                  className="w-full"
                  onClick={() => saveMutation.mutate()}
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? "Saving..." : "Save Promo Code"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-muted-foreground text-sm py-10 text-center">Loading promo codes...</div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold text-foreground">Event</TableHead>
                  <TableHead className="font-semibold text-foreground">Code</TableHead>
                  <TableHead className="font-semibold text-foreground">Discount</TableHead>
                  <TableHead className="font-semibold text-foreground">Applies To</TableHead>
                  <TableHead className="font-semibold text-foreground w-28 text-center">Uses</TableHead>
                  <TableHead className="font-semibold text-foreground w-28">Status</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {promoCodes?.map((pc) => (
                  <TableRow key={pc.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {(pc as any).events?.name_en ?? "—"}
                    </TableCell>
                    <TableCell>
                      <span className="font-mono font-semibold text-foreground tracking-widest text-sm bg-muted px-2 py-1 rounded">
                        {pc.code}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-foreground">
                      {pc.discount_type === "percentage"
                        ? `${pc.discount_value}%`
                        : `${Number(pc.discount_value).toFixed(2)} CHF`}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {pc.applicable_category_ids && (pc.applicable_category_ids as string[]).length > 0
                        ? `${(pc.applicable_category_ids as string[]).length} categor${(pc.applicable_category_ids as string[]).length !== 1 ? "ies" : "y"}`
                        : <span className="italic">All categories</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-sm text-foreground font-medium">
                        {pc.uses_count}
                        {pc.max_uses ? ` / ${pc.max_uses}` : ""}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          pc.status === "published"
                            ? "bg-green-50 text-green-700 border-green-200 text-xs"
                            : "bg-muted text-muted-foreground text-xs"
                        }
                      >
                        {pc.status === "published" ? "Published" : "Draft"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(pc)}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteMutation.mutate(pc.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {promoCodes?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-16 text-center">
                      <Tag className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No promo codes yet.</p>
                      <p className="text-xs text-muted-foreground/60 mt-1">
                        Create your first one using the button above.
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-border">
            {promoCodes?.map((pc) => (
              <div key={pc.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      {(pc as any).events?.name_en ?? "—"}
                    </p>
                    <span className="font-mono font-bold text-base tracking-widest text-foreground">
                      {pc.code}
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      pc.status === "published"
                        ? "bg-green-50 text-green-700 border-green-200 text-xs shrink-0"
                        : "bg-muted text-muted-foreground text-xs shrink-0"
                    }
                  >
                    {pc.status === "published" ? "Published" : "Draft"}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    Discount:{" "}
                    <span className="font-medium text-foreground">
                      {pc.discount_type === "percentage"
                        ? `${pc.discount_value}%`
                        : `${Number(pc.discount_value).toFixed(2)} CHF`}
                    </span>
                  </span>
                  <span>
                    Uses: <span className="font-medium text-foreground">{pc.uses_count}{pc.max_uses ? ` / ${pc.max_uses}` : ""}</span>
                  </span>
                  <span>
                    {pc.applicable_category_ids && (pc.applicable_category_ids as string[]).length > 0
                      ? `${(pc.applicable_category_ids as string[]).length} categor${(pc.applicable_category_ids as string[]).length !== 1 ? "ies" : "y"}`
                      : "All categories"}
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" size="sm" className="h-8" onClick={() => openEdit(pc)}>
                    <Pencil className="h-3 w-3 mr-1.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="h-8"
                    onClick={() => deleteMutation.mutate(pc.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-3 w-3 mr-1.5" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            {promoCodes?.length === 0 && (
              <div className="py-16 text-center">
                <Tag className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No promo codes yet.</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {total > PAGE_SIZE && (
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
                    className="h-8 w-8 p-0 text-xs"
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
          )}
        </div>
      )}
    </div>
  );
};

export default PromoCodesManager;
