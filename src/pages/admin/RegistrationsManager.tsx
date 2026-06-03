import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus,
  ChevronDown,
  ChevronUp,
  User,
  Mail,
  Phone,
  MapPin,
  Flag,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Megaphone,
  Tag,
  ExternalLink,
  Copy,
  Check,
  CreditCard,
  Clock,
  TrendingUp,
  Download,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { combinePhoneNumber, getCountryName, getCountryOptions } from "@/lib/countryData";
import {
  downloadRegistrationsCsv,
  fetchRegistrationsForExport,
  registrationsToCsv,
  slugify,
} from "@/lib/exportRegistrationsCsv";

const PAGE_SIZE = 20;

interface ParticipantForm {
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  phone: string;
  phone_country: string;
  address: string;
  postal_code: string;
  town: string;
  country: string;
  race_category_id: string;
}

const emptyParticipant = (): ParticipantForm => ({
  first_name: "",
  last_name: "",
  email: "",
  date_of_birth: "",
  phone: "",
  phone_country: "CH",
  address: "",
  postal_code: "",
  town: "",
  country: "CH",
  race_category_id: "",
});

const paymentStatusConfig: Record<string, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-green-50 text-green-700" },
  free: { label: "Free", className: "bg-blue-50 text-blue-700" },
  confirmed: { label: "Confirmed", className: "bg-green-50 text-green-700" },
  pending_payment: { label: "Pending Payment", className: "bg-amber-50 text-amber-700" },
};

const PaymentStatusBadge = ({ status }: { status: string }) => {
  const config = paymentStatusConfig[status] ?? { label: status, className: "bg-muted text-muted-foreground" };
  return (
    <Badge variant="outline" className={cn("text-xs font-medium border-0 whitespace-nowrap", config.className)}>
      {config.label}
    </Badge>
  );
};

const RegistrationsManager = () => {
  const countryOptions = getCountryOptions("en");
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [filterEventId, setFilterEventId] = useState<string>("all");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactPhoneCountry, setContactPhoneCountry] = useState("CH");
  const [participants, setParticipants] = useState<ParticipantForm[]>([emptyParticipant()]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // ── Queries ─────────────────────────────────────────────────────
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

  // Total count (and total participant sum) for the current filter — no pagination
  const { data: countData } = useQuery({
    queryKey: ["registrations_count", filterEventId, filterStatus],
    queryFn: async () => {
      let q = supabase
        .from("registrations")
        .select("total_participants", { count: "exact" });
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      if (filterStatus !== "all") q = q.eq("status", filterStatus);
      const { data, count, error } = await q;
      if (error) throw error;
      const totalParticipants = (data ?? []).reduce(
        (sum, r) => sum + (r.total_participants ?? 0),
        0
      );
      return { totalRegistrations: count ?? 0, totalParticipants };
    },
  });

  // Revenue stats — total collected and pending amount (unfiltered by status so always visible)
  const { data: revenueData } = useQuery({
    queryKey: ["registrations_revenue", filterEventId],
    queryFn: async () => {
      let q = supabase
        .from("registrations")
        .select("total_amount, status");
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      const { data, error } = await q;
      if (error) throw error;
      const rows = data ?? [];
      const collected = rows
        .filter((r) => r.status === "paid" || r.status === "confirmed" || r.status === "free")
        .reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);
      const pending = rows
        .filter((r) => r.status === "pending_payment")
        .reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);
      return { collected, pending };
    },
  });

  // Paginated registrations for current page + filter
  const { data: registrations, isLoading } = useQuery({
    queryKey: ["registrations", filterEventId, filterStatus, page],
    queryFn: async () => {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let q = supabase
        .from("registrations")
        .select("*, events(name_en)")
        .order("created_at", { ascending: false })
        .range(from, to);
      if (filterEventId !== "all") q = q.eq("event_id", filterEventId);
      if (filterStatus !== "all") q = q.eq("status", filterStatus);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const { data: allParticipants } = useQuery({
    queryKey: ["registration_participants"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registration_participants")
        .select("*, race_categories(name_en)");
      if (error) throw error;
      return data;
    },
  });

  const { data: allBuyerInfo } = useQuery({
    queryKey: ["buyer_info"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("buyer_info")
        .select("*");
      if (error) throw error;
      return data;
    },
  });

  // Categories filtered by the selected event in the dialog
  const { data: dialogCategories } = useQuery({
    queryKey: ["race_categories", selectedEventId],
    queryFn: async () => {
      if (!selectedEventId) return [];
      const { data, error } = await supabase
        .from("race_categories")
        .select("id, name_fr")
        .eq("event_id", selectedEventId)
        .eq("is_active", true)
        .order("name_fr");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedEventId,
  });

  // ── Mutations ────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: async () => {
      if (!selectedEventId) throw new Error("Please select an event.");
      if (!contactEmail.trim()) throw new Error("Contact email is required.");
      for (const p of participants) {
        if (!p.first_name.trim() || !p.last_name.trim() || !p.email.trim() || !p.date_of_birth || !p.race_category_id) {
          throw new Error("Please fill all required fields for every participant.");
        }
      }

      const { data: reg, error: regErr } = await supabase
        .from("registrations")
        .insert({
          contact_email: contactEmail.trim().toLowerCase(),
          contact_phone: combinePhoneNumber(contactPhoneCountry, contactPhone) || null,
          total_participants: participants.length,
          event_id: selectedEventId,
          // Admin-created registrations are considered manually completed:
          // we assign BIB numbers + send confirmation emails immediately.
          status: "confirmed",
        })
        .select()
        .single();
      if (regErr) throw regErr;

      const parts = participants.map((p, i) => ({
        registration_id: reg.id,
        first_name: p.first_name,
        last_name: p.last_name,
        email: p.email.trim().toLowerCase(),
        date_of_birth: p.date_of_birth,
        phone: combinePhoneNumber(p.phone_country, p.phone) || null,
        address: p.address || null,
        postal_code: p.postal_code || null,
        town: p.town || null,
        country: getCountryName(p.country, "en"),
        race_category_id: p.race_category_id,
        is_primary: i === 0,
      }));

      const { error: partErr } = await supabase.from("registration_participants").insert(parts);
      if (partErr) throw partErr;

      // Assign BIB numbers and send participant confirmation emails.
      // This mirrors the public flow completion step (free registrations) and the
      // paid flow step (Stripe webhook) which both invoke `send-confirmation-email`.
      try {
        const { error: emailErr } = await supabase.functions.invoke("send-confirmation-email", {
          body: { registrationId: reg.id },
        });
        if (emailErr) console.error("send-confirmation-email failed:", emailErr);
      } catch (e) {
        console.error("Failed to invoke send-confirmation-email:", e);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registrations"] });
      queryClient.invalidateQueries({ queryKey: ["registrations_count"] });
      queryClient.invalidateQueries({ queryKey: ["registration_participants"] });
      setDialogOpen(false);
      setSelectedEventId("");
      setContactEmail("");
      setContactPhone("");
      setContactPhoneCountry("CH");
      setParticipants([emptyParticipant()]);
      toast.success("Registration created successfully!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Helpers ──────────────────────────────────────────────────────
  const updatePart = (index: number, field: keyof ParticipantForm, value: string) => {
    setParticipants((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const getParticipants = (regId: string) =>
    allParticipants?.filter((p) => p.registration_id === regId) ?? [];

  const getBuyerInfo = (regId: string) =>
    allBuyerInfo?.find((b) => b.registration_id === regId) ?? null;

  const toggleExpand = (id: string) =>
    setExpandedId((prev) => (prev === id ? null : id));

  const totalRegistrations = countData?.totalRegistrations ?? 0;
  const totalParticipants = countData?.totalParticipants ?? 0;
  const totalPages = Math.ceil(totalRegistrations / PAGE_SIZE);

  const handleFilterChange = (value: string) => {
    setFilterEventId(value);
    setPage(0);
    setExpandedId(null);
  };

  const handleStatusFilterChange = (value: string) => {
    setFilterStatus(value);
    setPage(0);
    setExpandedId(null);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCsv = async () => {
    if (filterEventId === "all") {
      toast.error("Select an event to export registrations.");
      return;
    }

    const event = events?.find((ev) => ev.id === filterEventId);
    const eventLabel = event?.name_en ?? event?.name_fr ?? "event";

    setExporting(true);
    try {
      const rows = await fetchRegistrationsForExport(filterEventId);
      if (rows.length === 0) {
        toast.error("No registrations found for this event.");
        return;
      }

      const participantCount = rows.reduce(
        (sum, r) => sum + (r.registration_participants?.length ?? 0),
        0,
      );
      const csv = registrationsToCsv(rows);
      const dateStamp = format(new Date(), "yyyy-MM-dd");
      downloadRegistrationsCsv(`registrations-${slugify(eventLabel)}-${dateStamp}.csv`, csv);
      toast.success(
        `Exported ${rows.length} registration${rows.length !== 1 ? "s" : ""} (${participantCount} participant${participantCount !== 1 ? "s" : ""}).`,
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "Export failed";
      toast.error(message);
    } finally {
      setExporting(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Registrations</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {totalRegistrations} registration{totalRegistrations !== 1 ? "s" : ""}
            {" · "}
            {totalParticipants} participant{totalParticipants !== 1 ? "s" : ""} total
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

          <Button
            variant="outline"
            className="shrink-0"
            disabled={filterEventId === "all" || exporting}
            onClick={handleExportCsv}
            title={
              filterEventId === "all"
                ? "Select an event to export"
                : "Download all registrations for this event as CSV"
            }
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Export CSV
          </Button>

          {/* Payment status filter */}
          <Select value={filterStatus} onValueChange={handleStatusFilterChange}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="pending_payment">Pending Payment</SelectItem>
            </SelectContent>
          </Select>

          {/* Add dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="shrink-0">
                <Plus className="h-4 w-4 mr-2" />
                Add Registration
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>New Registration</DialogTitle>
              </DialogHeader>
              <div className="space-y-5 pt-1">
                {/* Event selection */}
                <div className="space-y-1.5">
                  <Label>Event <span className="text-destructive">*</span></Label>
                  <Select
                    value={selectedEventId}
                    onValueChange={(v) => {
                      setSelectedEventId(v);
                      // Reset category selections when event changes
                      setParticipants((prev) =>
                        prev.map((p) => ({ ...p, race_category_id: "" }))
                      );
                    }}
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

                {/* Contact info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Contact Email <span className="text-destructive">*</span></Label>
                    <Input
                      type="email"
                      placeholder="contact@example.com"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Contact Phone</Label>
                    <div className="grid gap-3 sm:grid-cols-[100px_minmax(0,1fr)]">
                      <Select value={contactPhoneCountry} onValueChange={setContactPhoneCountry}>
                        <SelectTrigger>
                          <SelectValue>
                            {countryOptions.find((option) => option.code === contactPhoneCountry)?.dialCode}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="max-h-72">
                          {countryOptions.map((option) => (
                            <SelectItem key={option.code} value={option.code}>
                              {option.name} ({option.dialCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="tel"
                        placeholder="Phone number"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Participants */}
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-foreground">Participants</p>
                  {participants.map((p, i) => (
                    <div
                      key={i}
                      className="border border-border rounded-lg p-4 space-y-3 bg-muted/30"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          Participant {i + 1}
                          {i === 0 && (
                            <Badge variant="secondary" className="text-[10px] py-0 h-4">
                              Primary
                            </Badge>
                          )}
                        </span>
                        {i > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-destructive hover:text-destructive hover:bg-destructive/10 text-xs"
                            onClick={() =>
                              setParticipants(participants.filter((_, idx) => idx !== i))
                            }
                          >
                            Remove
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">First Name <span className="text-destructive">*</span></Label>
                          <Input value={p.first_name} onChange={(e) => updatePart(i, "first_name", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Last Name <span className="text-destructive">*</span></Label>
                          <Input value={p.last_name} onChange={(e) => updatePart(i, "last_name", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Email <span className="text-destructive">*</span></Label>
                          <Input type="email" value={p.email} onChange={(e) => updatePart(i, "email", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Date of Birth <span className="text-destructive">*</span></Label>
                          <Input type="date" value={p.date_of_birth} onChange={(e) => updatePart(i, "date_of_birth", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Phone</Label>
                          <div className="grid gap-3">
                            <Select
                              value={p.phone_country}
                              onValueChange={(value) => updatePart(i, "phone_country", value)}
                            >
                              <SelectTrigger>
                                <SelectValue>
                                  {countryOptions.find((option) => option.code === p.phone_country)?.dialCode}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent className="max-h-72">
                                {countryOptions.map((option) => (
                                  <SelectItem key={option.code} value={option.code}>
                                    {option.name} ({option.dialCode})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input type="tel" value={p.phone} onChange={(e) => updatePart(i, "phone", e.target.value)} />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Country</Label>
                          <Select
                            value={p.country}
                            onValueChange={(value) => {
                              updatePart(i, "country", value);
                              if (!p.phone.trim()) {
                                updatePart(i, "phone_country", value);
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                              {countryOptions.map((option) => (
                                <SelectItem key={option.code} value={option.code}>
                                  {option.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Address</Label>
                          <Input value={p.address} onChange={(e) => updatePart(i, "address", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Postal Code</Label>
                          <Input value={p.postal_code} onChange={(e) => updatePart(i, "postal_code", e.target.value)} />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label className="text-xs">Town</Label>
                          <Input value={p.town} onChange={(e) => updatePart(i, "town", e.target.value)} />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">Race Category <span className="text-destructive">*</span></Label>
                        <Select
                          value={p.race_category_id}
                          onValueChange={(v) => updatePart(i, "race_category_id", v)}
                          disabled={!selectedEventId}
                        >
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                selectedEventId ? "Select a category" : "Select an event first"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {dialogCategories?.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name_fr}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setParticipants([...participants, emptyParticipant()])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Another Participant
                </Button>
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate()}
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? "Creating..." : "Create Registration"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Revenue stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-green-50 flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Revenue Collected</p>
            <p className="text-xl font-bold text-foreground mt-0.5">
              {revenueData?.collected != null
                ? revenueData.collected === 0
                  ? "CHF 0.00"
                  : `CHF ${revenueData.collected.toFixed(2)}`
                : "—"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending Payment</p>
            <p className="text-xl font-bold text-foreground mt-0.5">
              {revenueData?.pending != null
                ? revenueData.pending === 0
                  ? "CHF 0.00"
                  : `CHF ${revenueData.pending.toFixed(2)}`
                : "—"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Registrations</p>
            <p className="text-xl font-bold text-foreground mt-0.5">
              {totalRegistrations}
              <span className="text-sm font-normal text-muted-foreground ml-1.5">
                · {totalParticipants} participants
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          Loading registrations...
        </div>
      ) : registrations?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border border-dashed border-border rounded-xl text-center">
          <User className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No registrations yet</p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            {filterEventId !== "all"
              ? "No registrations for this event."
              : "Create the first one using the button above."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold text-foreground">Event</TableHead>
                  <TableHead className="font-semibold text-foreground">Contact Email</TableHead>
                  <TableHead className="font-semibold text-foreground">Phone</TableHead>
                  <TableHead className="font-semibold text-foreground w-28 text-center"># Participants</TableHead>
                  <TableHead className="font-semibold text-foreground w-24">Total</TableHead>
                  <TableHead className="font-semibold text-foreground w-28">Promo</TableHead>
                  <TableHead className="font-semibold text-foreground w-32">Status</TableHead>
                  <TableHead className="font-semibold text-foreground w-36">Registered</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                 {registrations?.map((reg) => {
                  const parts = getParticipants(reg.id);
                  const buyer = getBuyerInfo(reg.id);
                  const isExpanded = expandedId === reg.id;
                  return (
                    <>
                      <TableRow
                        key={reg.id}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isExpanded ? "bg-accent/20" : "hover:bg-muted/30"
                        )}
                        onClick={() => parts.length > 0 && toggleExpand(reg.id)}
                      >
                        <TableCell className="text-sm text-muted-foreground">
                          {(reg as any).events?.name_en ?? "—"}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {reg.contact_email}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {reg.contact_phone || "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                            {reg.total_participants}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm font-medium text-foreground">
                          {(reg as any).total_amount != null
                            ? Number((reg as any).total_amount) === 0
                              ? <span className="text-muted-foreground italic text-xs">Free</span>
                              : `${Number((reg as any).total_amount).toFixed(2)}`
                            : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          {(reg as any).promo_code_used ? (
                            <span className="font-mono text-xs font-semibold bg-muted px-2 py-0.5 rounded tracking-widest text-foreground">
                              {(reg as any).promo_code_used}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <PaymentStatusBadge status={reg.status ?? "pending"} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            {format(new Date(reg.created_at), "dd MMM yyyy")}
                          </span>
                        </TableCell>
                        <TableCell>
                          {parts.length > 0 && (
                            <button
                              className="flex items-center justify-center h-6 w-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              aria-label={isExpanded ? "Collapse" : "Expand"}
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                          )}
                        </TableCell>
                      </TableRow>

                      {/* Expanded panel */}
                      {isExpanded && parts.length > 0 && (
                        <TableRow
                          key={`${reg.id}-expanded`}
                          className="bg-accent/10 hover:bg-accent/10"
                        >
                           <TableCell colSpan={9} className="p-0">
                            <div className="px-6 py-4 border-t border-border/60 space-y-5">

                              {/* Buyer info */}
                              {buyer && (
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                                    <ShoppingBag className="h-3 w-3" />
                                    Buyer Information
                                  </p>
                                  <div className="bg-card rounded-lg border border-border/60 p-4 shadow-sm max-w-lg">
                                    <p className="text-sm font-semibold text-foreground mb-2">
                                      {buyer.first_name} {buyer.last_name}
                                    </p>
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                                      <div className="flex items-center gap-1.5 text-muted-foreground">
                                        <Mail className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{buyer.email}</span>
                                      </div>
                                      <div className="flex items-center gap-1.5 text-muted-foreground">
                                        <Phone className="h-3 w-3 shrink-0" />
                                        <span>{buyer.phone}</span>
                                      </div>
                                      <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                                        <Megaphone className="h-3 w-3 shrink-0" />
                                        <span>Heard about us: <span className="text-foreground font-medium">{buyer.heard_about.replace(/_/g, " ")}</span></span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Financial summary */}
                              {((reg as any).total_amount != null || (reg as any).promo_code_used || (reg as any).stripe_session_id) && (
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                                    <Tag className="h-3 w-3" />
                                    Payment Summary
                                  </p>
                                  <div className="bg-card rounded-lg border border-border/60 p-4 shadow-sm max-w-sm space-y-1.5 text-sm">
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="text-muted-foreground">Status</span>
                                      <PaymentStatusBadge status={reg.status ?? "pending"} />
                                    </div>
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Tag className="h-3 w-3 shrink-0" />
                                        Promo Code
                                      </span>
                                      <span className="font-mono font-semibold text-foreground tracking-widest text-xs bg-muted px-2 py-0.5 rounded">
                                        {(reg as any).promo_code_used ?? "-"}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="text-muted-foreground">Discount</span>
                                      <span className={cn("font-medium", (reg as any).discount_amount != null && (reg as any).discount_amount > 0 ? "text-green-700" : "text-muted-foreground")}>
                                        {(reg as any).discount_amount != null && (reg as any).discount_amount > 0 ? `−${Number((reg as any).discount_amount).toFixed(2)} CHF` : "-"}
                                      </span>
                                    </div>
                                    {(reg as any).total_amount != null && (
                                      <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-1.5 mt-1.5">
                                        <span className="font-semibold text-foreground">
                                          {reg.status === "pending_payment" ? "Amount Due" : "Total"}
                                        </span>
                                        <span className={cn(
                                          "font-bold",
                                          reg.status === "pending_payment" ? "text-amber-600" : "text-primary"
                                        )}>
                                          {Number((reg as any).total_amount) === 0
                                            ? "Free"
                                            : `${Number((reg as any).total_amount).toFixed(2)} CHF`}
                                        </span>
                                      </div>
                                    )}
                                    {(reg as any).paid_at && (
                                      <div className="flex items-center justify-between gap-4">
                                        <span className="text-muted-foreground">Paid at</span>
                                        <span className="font-medium text-foreground text-xs">
                                          {format(new Date((reg as any).paid_at), "dd MMM yyyy, HH:mm")}
                                        </span>
                                      </div>
                                    )}
                                    {(reg as any).stripe_payment_intent_id && (
                                      <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-1.5 mt-1.5">
                                        <span className="text-muted-foreground flex items-center gap-1.5">
                                          <CreditCard className="h-3 w-3 shrink-0" />
                                          Payment Intent
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-mono text-xs text-muted-foreground truncate max-w-[110px]">
                                            {(reg as any).stripe_payment_intent_id}
                                          </span>
                                          <button
                                            onClick={(e) => { e.stopPropagation(); copyToClipboard((reg as any).stripe_payment_intent_id, reg.id + "_pi"); }}
                                            className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                                            title="Copy Payment Intent ID"
                                          >
                                            {copiedId === reg.id + "_pi"
                                              ? <Check className="h-3 w-3 text-green-600" />
                                              : <Copy className="h-3 w-3" />}
                                          </button>
                                          <a
                                            href={`https://dashboard.stripe.com/payments/${(reg as any).stripe_payment_intent_id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                                            title="View in Stripe (refund from here)"
                                          >
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        </div>
                                      </div>
                                    )}
                                    {(reg as any).stripe_session_id && (
                                      <div className="flex items-center justify-between gap-4">
                                        <span className="text-muted-foreground flex items-center gap-1.5">
                                          <CreditCard className="h-3 w-3 shrink-0 opacity-50" />
                                          Session
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-mono text-xs text-muted-foreground truncate max-w-[110px]">
                                            {(reg as any).stripe_session_id}
                                          </span>
                                          <button
                                            onClick={(e) => { e.stopPropagation(); copyToClipboard((reg as any).stripe_session_id, reg.id + "_session"); }}
                                            className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                                            title="Copy Session ID"
                                          >
                                            {copiedId === reg.id + "_session"
                                              ? <Check className="h-3 w-3 text-green-600" />
                                              : <Copy className="h-3 w-3" />}
                                          </button>
                                          <a
                                            href={`https://dashboard.stripe.com/checkout/sessions/${(reg as any).stripe_session_id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                                            title="View Checkout Session in Stripe"
                                          >
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Participants */}
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                                  Participants ({parts.length})
                                </p>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                  {parts.map((p: any) => (
                                    <div
                                      key={p.id}
                                      className="bg-card rounded-lg border border-border/60 p-4 shadow-sm"
                                    >
                                      <div className="flex items-start justify-between gap-2 mb-3">
                                        <div>
                                          <p className="text-sm font-semibold text-foreground">
                                            {p.first_name} {p.last_name}
                                          </p>
                                          <p className="text-xs text-muted-foreground mt-0.5">
                                            {p.race_categories?.name_en ?? "No category"}
                                          </p>
                                        </div>
                                        {p.is_primary && (
                                          <Badge className="text-[10px] py-0 h-4 shrink-0 bg-primary/10 text-primary border-0 font-semibold">
                                            Primary
                                          </Badge>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                                        <div className="flex items-center gap-1.5 text-muted-foreground col-span-2">
                                          <Mail className="h-3 w-3 shrink-0" />
                                          <span className="truncate">{p.email}</span>
                                          {p.confirmation_email_sent_at ? (
                                            <span className="text-green-700 font-medium shrink-0">· Sent</span>
                                          ) : (
                                            <span className="text-amber-700 font-medium shrink-0">· Not sent</span>
                                          )}
                                        </div>
                                        {p.phone && (
                                          <div className="flex items-center gap-1.5 text-muted-foreground">
                                            <Phone className="h-3 w-3 shrink-0" />
                                            <span>{p.phone}</span>
                                          </div>
                                        )}
                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                          <CalendarDays className="h-3 w-3 shrink-0" />
                                          <span>
                                            DOB:{" "}
                                            {p.date_of_birth
                                              ? format(new Date(p.date_of_birth + "T00:00:00"), "dd MMM yyyy")
                                              : "—"}
                                          </span>
                                        </div>
                                        {(p.town || p.country) && (
                                          <div className="flex items-center gap-1.5 text-muted-foreground">
                                            <MapPin className="h-3 w-3 shrink-0" />
                                            <span className="truncate">
                                              {[p.postal_code, p.town, p.country]
                                                .filter(Boolean)
                                                .join(", ")}
                                            </span>
                                          </div>
                                        )}
                                        {p.address && (
                                          <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                                            <Flag className="h-3 w-3 shrink-0" />
                                            <span className="truncate">{p.address}</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-border">
            {registrations?.map((reg) => {
              const parts = getParticipants(reg.id);
              const buyer = getBuyerInfo(reg.id);
              const isExpanded = expandedId === reg.id;
              return (
                <div key={reg.id} className="p-4">
                  <div
                    className="flex items-start justify-between gap-2 cursor-pointer"
                    onClick={() => parts.length > 0 && toggleExpand(reg.id)}
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground mb-0.5">
                        {(reg as any).events?.name_en ?? "—"}
                      </p>
                      <p className="text-sm font-semibold text-foreground truncate">
                        {reg.contact_email}
                      </p>
                      {reg.contact_phone && (
                        <p className="text-xs text-muted-foreground mt-0.5">{reg.contact_phone}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-medium border-0 h-5",
                            reg.status === "confirmed"
                              ? "bg-green-50 text-green-700"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {reg.status ?? "pending"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {reg.total_participants} participant
                          {reg.total_participants !== 1 ? "s" : ""}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(reg.created_at), "dd MMM yyyy")}
                        </span>
                      </div>
                    </div>
                    {parts.length > 0 && (
                      <button className="shrink-0 p-1 text-muted-foreground">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Mobile expanded */}
                  {isExpanded && parts.length > 0 && (
                    <div className="mt-4 space-y-4 pt-3 border-t border-border/60">

                      {/* Buyer info — mobile */}
                      {buyer && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                            <ShoppingBag className="h-3 w-3" />
                            Buyer Information
                          </p>
                          <div className="bg-muted/40 rounded-lg p-3 space-y-1.5">
                            <p className="text-sm font-semibold text-foreground">
                              {buyer.first_name} {buyer.last_name}
                            </p>
                            <p className="text-xs text-muted-foreground">{buyer.email}</p>
                            <p className="text-xs text-muted-foreground">{buyer.phone}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Megaphone className="h-3 w-3 shrink-0" />
                              {buyer.heard_about.replace(/_/g, " ")}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Financial summary — mobile */}
                      {((reg as any).total_amount != null || (reg as any).promo_code_used) && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                            <Tag className="h-3 w-3" />
                            Payment Summary
                          </p>
                          <div className="bg-muted/40 rounded-lg p-3 space-y-1.5 text-xs">
                            {(reg as any).promo_code_used && (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground">Promo Code</span>
                                <span className="font-mono font-semibold tracking-widest text-foreground">
                                  {(reg as any).promo_code_used}
                                </span>
                              </div>
                            )}
                            {(reg as any).discount_amount > 0 && (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground">Discount</span>
                                <span className="font-medium text-green-700">
                                  −{Number((reg as any).discount_amount).toFixed(2)} CHF
                                </span>
                              </div>
                            )}
                            {(reg as any).total_amount != null && (
                              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-1.5 mt-1">
                                <span className="font-semibold text-foreground">Total Paid</span>
                                <span className="font-bold text-primary">
                                  {Number((reg as any).total_amount) === 0
                                    ? "Free"
                                    : `${Number((reg as any).total_amount).toFixed(2)} CHF`}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Participants — mobile */}
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          Participants
                        </p>
                        {parts.map((p: any) => (
                          <div key={p.id} className="bg-muted/40 rounded-lg p-3 space-y-1.5 mb-2 last:mb-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-foreground">
                                {p.first_name} {p.last_name}
                              </p>
                              {p.is_primary && (
                                <Badge className="text-[10px] py-0 h-4 bg-primary/10 text-primary border-0">
                                  Primary
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {p.race_categories?.name_en}
                            </p>
                            <p className="text-xs text-muted-foreground">{p.email}</p>
                            <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
                              <span>
                                DOB:{" "}
                                {p.date_of_birth
                                  ? format(new Date(p.date_of_birth + "T00:00:00"), "dd MMM yyyy")
                                  : "—"}
                              </span>
                              {p.phone && <span>{p.phone}</span>}
                              {(p.postal_code || p.town || p.country) && (
                                <span>
                                  {[p.postal_code, p.town, p.country].filter(Boolean).join(", ")}
                                </span>
                              )}
                            </div>
                            {p.address && (
                              <p className="text-xs text-muted-foreground">{p.address}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
            <p className="text-xs text-muted-foreground">
              Page {page + 1} of {Math.max(totalPages, 1)}
              <span className="hidden sm:inline">
                {" "}· showing {totalRegistrations === 0 ? 0 : page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalRegistrations)} of {totalRegistrations}
              </span>
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                disabled={page === 0}
                onClick={() => { setPage((p) => p - 1); setExpandedId(null); }}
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
                  onClick={() => { setPage(i); setExpandedId(null); }}
                >
                  {i + 1}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                disabled={page >= totalPages - 1}
                onClick={() => { setPage((p) => p + 1); setExpandedId(null); }}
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

export default RegistrationsManager;
