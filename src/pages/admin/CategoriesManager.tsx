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
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { COMPLETED_REGISTRATION_STATUSES } from "@/lib/registrationStatus";

// Stripe standard pricing for Switzerland (stripe.com/en-ch/pricing)
const STRIPE_CH_RATE = 0.029;       // 2.9% for Swiss-issued cards
const STRIPE_INTL_RATE = 0.0325;    // 3.25% for international cards
const STRIPE_FIXED_FEE = 0.30;      // CHF 0.30 per transaction (both card types)

function calcStripeFee(price: number, rate: number) {
  if (price <= 0) return { fee: 0, net: 0 };
  const fee = price * rate + STRIPE_FIXED_FEE;
  return { fee: Math.round(fee * 100) / 100, net: Math.round((price - fee) * 100) / 100 };
}

const StripeFeeBreakdown = ({ price }: { price: number }) => {
  if (!price || price <= 0) return null;
  const ch = calcStripeFee(price, STRIPE_CH_RATE);
  const intl = calcStripeFee(price, STRIPE_INTL_RATE);
  const fmt = (n: number) => `CHF ${n.toFixed(2)}`;
  return (
    <div className="rounded-md border border-border/60 bg-muted/40 px-3 py-2.5 space-y-2 text-xs">
      <div className="flex items-center gap-1.5 text-muted-foreground font-semibold uppercase tracking-wider mb-1">
        <Info className="h-3 w-3 shrink-0" />
        Stripe fee estimate
      </div>
      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 gap-y-1 items-center">
        <span className="text-muted-foreground font-medium">Swiss card (2.9% + 0.30)</span>
        <span className="text-right text-muted-foreground">−{fmt(ch.fee)}</span>
        <span className="text-muted-foreground">→</span>
        <span className="text-right font-semibold text-foreground">{fmt(ch.net)}</span>

        <span className="text-muted-foreground font-medium">Intl card (3.25% + 0.30)</span>
        <span className="text-right text-muted-foreground">−{fmt(intl.fee)}</span>
        <span className="text-muted-foreground">→</span>
        <span className="text-right font-semibold text-foreground">{fmt(intl.net)}</span>
      </div>
      <p className="text-[10px] text-muted-foreground/70 pt-0.5">
        Stripe standard pricing · stripe.com/en-ch/pricing
      </p>
    </div>
  );
};

const PAGE_SIZE = 20;

interface CategoryForm {
  name_fr: string;
  name_en: string;
  description_fr: string;
  description_en: string;
  start_time: string;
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
  start_time: "",
  max_participants: "",
  registration_fee: "0",
  is_active: true,
  event_id: "",
};

const pad2 = (n: number) => n.toString().padStart(2, "0");

/** Show stored category start as local HH:mm for <input type="time"> */
const isoToTimeInput = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/** Combine calendar date from the event with admin-chosen wall-clock time (browser local). */
const combineEventDateAndTime = (
  eventDate: string | null | undefined,
  timeHHMM: string,
): string | null => {
  const t = timeHHMM.trim();
  if (!t) return null;
  const datePart = !eventDate
    ? null
    : eventDate.includes("T")
      ? eventDate.split("T")[0]!
      : eventDate.slice(0, 10);
  if (!datePart) return null;
  const [hs, ms] = t.split(":");
  const h = parseInt(hs ?? "0", 10);
  const m = parseInt(ms ?? "0", 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const d = new Date(`${datePart}T${pad2(h)}:${pad2(m)}:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
};

type ParticipantAggregateRow = {
  race_category_id: string;
  registration_id: string;
  race_categories: { registration_fee: number | null } | null;
  registrations: { total_amount: number | null } | null;
};

type CategoryRow = {
  id: string;
  name_fr: string;
  name_en: string;
  description_fr: string | null;
  description_en: string | null;
  start_time: string | null;
  max_participants: number | null;
  registration_fee: number | null;
  is_active: boolean;
  event_id: string;
  events: { name_en: string | null; name_fr: string | null } | null;
};

const CategoriesManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [page, setPage] = useState(0);
  const [filterEventId, setFilterEventId] = useState<string>("all");

  // Total count for pagination label
  const { data: totalCount } = useQuery({
    queryKey: ["race_categories_count", filterEventId],
    queryFn: async () => {
      let q = supabase.from("race_categories").select("*", { count: "exact", head: true });
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: categories, isLoading } = useQuery({
    queryKey: ["race_categories", page, filterEventId],
    queryFn: async () => {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let q = supabase
        .from("race_categories")
        .select("*, events(name_en, name_fr)")
        .order("name_en");
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      const { data, error } = await q.range(from, to);
      if (error) throw error;
      return (data ?? []) as CategoryRow[];
    },
  });

  const { data: events } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, name_en, name_fr, event_date")
        .order("event_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: categoryTotals } = useQuery({
    queryKey: ["race_categories_aggregates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registration_participants")
        .select(
          "race_category_id, registration_id, race_categories(registration_fee), registrations!inner(total_amount, status)",
        )
        .in("registrations.status", [...COMPLETED_REGISTRATION_STATUSES]);
      if (error) throw error;

      const rows = (data ?? []) as ParticipantAggregateRow[];
      const byRegistration: Record<string, ParticipantAggregateRow[]> = {};

      for (const row of rows) {
        if (!byRegistration[row.registration_id]) byRegistration[row.registration_id] = [];
        byRegistration[row.registration_id].push(row);
      }

      const totals: Record<string, { totalParticipants: number; totalAmount: number }> = {};

      for (const registrationRows of Object.values(byRegistration)) {
        const registrationTotal = Number(registrationRows[0]?.registrations?.total_amount ?? 0);
        const grossTotal = registrationRows.reduce(
          (sum, row) => sum + Number(row.race_categories?.registration_fee ?? 0),
          0
        );
        const fallbackShare = registrationRows.length > 0 ? registrationTotal / registrationRows.length : 0;

        for (const row of registrationRows) {
          const categoryId = row.race_category_id;
          const categoryFee = Number(row.race_categories?.registration_fee ?? 0);
          const receivedAmount = grossTotal > 0
            ? registrationTotal * (categoryFee / grossTotal)
            : fallbackShare;

          if (!totals[categoryId]) totals[categoryId] = { totalParticipants: 0, totalAmount: 0 };
          totals[categoryId].totalParticipants += 1;
          totals[categoryId].totalAmount += receivedAmount;
        }
      }

      return totals;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.event_id) throw new Error("Please select an event.");
      if (!form.name_fr.trim() || !form.name_en.trim()) throw new Error("Both names are required.");

      const selectedEvent = events?.find((e) => e.id === form.event_id);
      const startIso = form.start_time.trim()
        ? combineEventDateAndTime(selectedEvent?.event_date ?? null, form.start_time)
        : null;
      if (form.start_time.trim() && !startIso) {
        throw new Error("This event has no date — set the event date first, or clear start time.");
      }

      const payload = {
        name_fr: form.name_fr.trim(),
        name_en: form.name_en.trim(),
        description_fr: form.description_fr || null,
        description_en: form.description_en || null,
        start_time: startIso,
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

  const openEdit = (c: CategoryRow) => {
    setEditingId(c.id);
    setForm({
      name_fr: c.name_fr,
      name_en: c.name_en,
      description_fr: c.description_fr || "",
      description_en: c.description_en || "",
      start_time: isoToTimeInput(c.start_time),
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Race Categories</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total} categor{total !== 1 ? "ies" : "y"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={filterEventId}
            onValueChange={(v) => {
              setFilterEventId(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Filter by event" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All events</SelectItem>
              {events?.map((ev) => (
                <SelectItem key={ev.id} value={ev.id}>
                  {ev.name_fr || ev.name_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                        {ev.name_fr || ev.name_en}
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

              <div className="space-y-1.5">
                <Label>Start time (same day as the event)</Label>
                <Input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                />
                <p className="text-[11px] text-muted-foreground">
                  Only the clock time is stored; the calendar date comes from the event.
                </p>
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

              <StripeFeeBreakdown price={parseFloat(form.registration_fee) || 0} />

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
                <TableHead>Start Time</TableHead>
                <TableHead>Max Participants</TableHead>
                <TableHead>Fee (CHF)</TableHead>
                <TableHead className="w-36 text-center">Participants</TableHead>
                <TableHead className="w-40 text-right">Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories?.map((c) => {
                const totals = categoryTotals?.[c.id] ?? { totalParticipants: 0, totalAmount: 0 };
                return (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.events?.name_fr ?? c.events?.name_en ?? "—"}
                    </TableCell>
                    <TableCell className="font-medium">{c.name_en}</TableCell>
                    <TableCell>{c.name_fr}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {c.start_time
                        ? new Date(c.start_time).toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          })
                        : "—"}
                    </TableCell>
                    <TableCell>{c.max_participants ?? "—"}</TableCell>
                    <TableCell>{c.registration_fee ?? 0}</TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center justify-center h-6 min-w-8 px-2 rounded-full bg-primary/10 text-primary text-xs font-bold tabular-nums">
                        {totals.totalParticipants}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-foreground tabular-nums">
                      {totals.totalAmount === 0 ? (
                        <span className="text-muted-foreground italic text-xs">Free</span>
                      ) : (
                        `${totals.totalAmount.toFixed(2)} CHF`
                      )}
                    </TableCell>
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
                );
              })}
              {categories?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-muted-foreground py-10">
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
