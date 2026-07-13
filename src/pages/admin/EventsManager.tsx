import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, CalendarDays, Globe, EyeOff } from "lucide-react";
import { format } from "date-fns";
import ImageUpload from "@/components/ImageUpload";
import { COMPLETED_REGISTRATION_STATUSES } from "@/lib/registrationStatus";

interface EventForm {
  name_fr: string;
  name_en: string;
  event_date: string;
  publish_status: "draft" | "published";
  location: string;
  image_url: string;
  description_fr: string;
  description_en: string;
  disclaimer_fr: string;
  disclaimer_en: string;
  bib_top_color: string;
  bib_bottom_color: string;
}

const emptyForm: EventForm = {
  name_fr: "",
  name_en: "",
  event_date: "",
  publish_status: "draft",
  location: "",
  image_url: "",
  description_fr: "",
  description_en: "",
  disclaimer_fr: `📩 Votre dossard vous sera envoyé directement sur votre adresse email après l'inscription.

🖨️ Merci d'imprimer votre dossard et de l'apporter avec vous le jour de l'événement.

📌 Des épingles de sûreté seront distribuées lors de l'événement.

⏰ Veuillez arriver 30 minutes avant l'heure de départ de votre catégorie.

🎟️ Le billet n'est pas remboursable sauf en cas d'annulation de la course.

⚠️ Nous déclinons toute responsabilité en cas d'accident ou de vol lors de nos événements.

🏆 Remise des prix sur le podium à 13h30.`,
  disclaimer_en: `📩 Your race bib will be sent directly to your email address after registration.

🖨️ Please print your race bib and bring it with you on the day of the event.

📌 Safety pins will be distributed at the event.

⏰ Please arrive 30 minutes before your category's start time.

🎟️ Tickets are non-refundable except in the event of race cancellation.

⚠️ We are not responsible for any accidents or thefts that may occur during our events.

🏆 Awards ceremony on the podium at 1:30 PM.`,
  bib_top_color: "#1E90FF",
  bib_bottom_color: "#FF13B7",
};

const EventsManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);

  const { data: events, isLoading } = useQuery({
    queryKey: ["events_full"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: eventTotals } = useQuery({
    queryKey: ["events_aggregates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registrations")
        .select("event_id, total_participants, total_amount")
        .in("status", [...COMPLETED_REGISTRATION_STATUSES])
        .limit(5000);
      if (error) throw error;

      const totals: Record<
        string,
        { totalParticipants: number; totalAmount: number }
      > = {};

      for (const r of data ?? []) {
        const eventId = r.event_id;
        if (!totals[eventId]) totals[eventId] = { totalParticipants: 0, totalAmount: 0 };
        totals[eventId].totalParticipants += Number(r.total_participants) || 0;
        totals[eventId].totalAmount += Number(r.total_amount) || 0;
      }

      return totals;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.name_fr.trim() || !form.name_en.trim()) {
        throw new Error("Both French and English names are required.");
      }
      if (!form.event_date) throw new Error("Event date is required.");

      const payload = {
        name_fr: form.name_fr.trim(),
        name_en: form.name_en.trim(),
        event_date: form.event_date,
        publish_status: form.publish_status,
        location: form.location.trim() || null,
        image_url: form.image_url.trim() || null,
        description_fr: form.description_fr.trim() || null,
        description_en: form.description_en.trim() || null,
        disclaimer_fr: form.disclaimer_fr.trim() || null,
        disclaimer_en: form.disclaimer_en.trim() || null,
        bib_top_color: form.bib_top_color || "#1E90FF",
        bib_bottom_color: form.bib_bottom_color || "#FF13B7",
      };

      if (editingId) {
        const { error } = await supabase.from("events").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("events").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events_full"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success(editingId ? "Event updated!" : "Event created!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events_full"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success("Event deleted!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  /** Instantly toggle publish_status for a single event row */
  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, current }: { id: string; current: string }) => {
      const next = current === "published" ? "draft" : "published";
      const { error } = await supabase.from("events").update({ publish_status: next }).eq("id", id);
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => {
      queryClient.invalidateQueries({ queryKey: ["events_full"] });
      queryClient.invalidateQueries({ queryKey: ["events-open"] });
      toast.success(next === "published" ? "Event published — now visible on the website." : "Event set to draft — hidden from the website.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (ev: NonNullable<typeof events>[number]) => {
    setEditingId(ev.id);
    setForm({
      name_fr: ev.name_fr,
      name_en: ev.name_en,
      event_date: ev.event_date,
      publish_status: (ev.publish_status as "draft" | "published") ?? "draft",
      location: ev.location ?? "",
      image_url: ev.image_url ?? "",
      description_fr: ev.description_fr ?? "",
      description_en: ev.description_en ?? "",
      disclaimer_fr: ev.disclaimer_fr ?? "",
      disclaimer_en: ev.disclaimer_en ?? "",
      bib_top_color: (ev as Record<string, unknown>).bib_top_color as string ?? "#1E90FF",
      bib_bottom_color: (ev as Record<string, unknown>).bib_bottom_color as string ?? "#FF13B7",
    });
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-foreground">Events</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Add Event
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Event" : "Add Event"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 pt-1">

              {/* Names */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Name (FR) <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name_fr}
                    placeholder="My KM"
                    onChange={(e) => setForm({ ...form, name_fr: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Name (EN) <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name_en}
                    placeholder="My KM"
                    onChange={(e) => setForm({ ...form, name_en: e.target.value })}
                  />
                </div>
              </div>

              {/* Race date */}
              <div className="space-y-1.5">
                <Label>Race Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={form.event_date}
                  onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                />
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input
                  value={form.location}
                  placeholder="e.g. Lausanne, Switzerland"
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>

              {/* Image */}
              <div className="space-y-1.5">
                <Label>Event Image</Label>
                <ImageUpload
                  value={form.image_url}
                  onChange={(url) => setForm({ ...form, image_url: url })}
                  bucket="images"
                  folder="events"
                />
              </div>

              {/* Description */}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-foreground">Description</p>
                <div className="space-y-1.5">
                  <Label>Description (FR)</Label>
                  <Textarea
                    value={form.description_fr}
                    placeholder="Description en français..."
                    rows={3}
                    onChange={(e) => setForm({ ...form, description_fr: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Description (EN)</Label>
                  <Textarea
                    value={form.description_en}
                    placeholder="Description in English..."
                    rows={3}
                    onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                  />
                </div>
              </div>

              {/* Disclaimer */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Disclaimer</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Shown in red on the event detail page. Supports HTML (e.g. &lt;strong&gt;, &lt;br&gt;).
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label>Disclaimer (FR)</Label>
                  <Textarea
                    value={form.disclaimer_fr}
                    placeholder="Avertissement en français..."
                    rows={3}
                    onChange={(e) => setForm({ ...form, disclaimer_fr: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Disclaimer (EN)</Label>
                  <Textarea
                    value={form.disclaimer_en}
                    placeholder="Disclaimer in English..."
                    rows={3}
                    onChange={(e) => setForm({ ...form, disclaimer_en: e.target.value })}
                  />
                </div>
              </div>

              {/* BIB Colors */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">BIB PDF Strip Colors</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Colors for the top (logo) and bottom (name) strips on the participant BIB PDF.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Top Strip Color</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.bib_top_color}
                        onChange={(e) => setForm({ ...form, bib_top_color: e.target.value })}
                        className="h-9 w-12 cursor-pointer rounded border border-input bg-background p-0.5"
                      />
                      <Input
                        value={form.bib_top_color}
                        placeholder="#1E90FF"
                        maxLength={7}
                        onChange={(e) => setForm({ ...form, bib_top_color: e.target.value })}
                        className="font-mono uppercase"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bottom Strip Color</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.bib_bottom_color}
                        onChange={(e) => setForm({ ...form, bib_bottom_color: e.target.value })}
                        className="h-9 w-12 cursor-pointer rounded border border-input bg-background p-0.5"
                      />
                      <Input
                        value={form.bib_bottom_color}
                        placeholder="#FF13B7"
                        maxLength={7}
                        onChange={(e) => setForm({ ...form, bib_bottom_color: e.target.value })}
                        className="font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>
                {/* Preview */}
                <div className="rounded-md overflow-hidden border border-border h-10 flex">
                  <div className="flex-1" style={{ background: form.bib_top_color }} />
                  <div className="flex-[3] bg-white flex items-center justify-center text-xs text-muted-foreground">preview</div>
                  <div className="flex-1" style={{ background: form.bib_bottom_color }} />
                </div>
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
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (FR)</TableHead>
                <TableHead>Race Date</TableHead>
                <TableHead className="w-36 text-center">Participants</TableHead>
                <TableHead className="w-40 text-right">Total Amount</TableHead>
                <TableHead>Visibility</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events?.map((ev) => {
                const isPublished = ev.publish_status === "published";
                const totals = eventTotals?.[ev.id] ?? { totalParticipants: 0, totalAmount: 0 };
                return (
                  <TableRow key={ev.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {ev.image_url && (
                          <img
                            src={ev.image_url}
                            alt={ev.name_en}
                            className="h-8 w-12 object-cover rounded"
                          />
                        )}
                        {ev.name_en}
                      </div>
                    </TableCell>
                    <TableCell>{ev.name_fr}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5 text-sm">
                        <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                        {format(new Date(ev.event_date + "T00:00:00"), "dd MMM yyyy")}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center justify-center h-6 min-w-8 px-2 rounded-full bg-primary/10 text-primary text-xs font-bold tabular-nums">
                        {totals.totalParticipants}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-foreground tabular-nums">
                      {totals.totalAmount === 0 ? (
                        <span className="text-muted-foreground italic text-xs">No collection yet</span>
                      ) : (
                        `${totals.totalAmount.toFixed(2)} CHF`
                      )}
                    </TableCell>
                    <TableCell>
                      {/* Instant publish / draft toggle */}
                      <Button
                        size="sm"
                        variant={isPublished ? "default" : "outline"}
                        className={`gap-1.5 text-xs font-semibold ${
                          isPublished
                            ? "bg-green-600 hover:bg-green-700 text-white border-green-600"
                            : "text-muted-foreground"
                        }`}
                        disabled={togglePublishMutation.isPending}
                        onClick={() =>
                          togglePublishMutation.mutate({ id: ev.id, current: ev.publish_status })
                        }
                      >
                        {isPublished ? (
                          <>
                            <Globe className="h-3.5 w-3.5" />
                            Published
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Draft
                          </>
                        )}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(ev)}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Delete "${ev.name_en}"? This will also delete all associated categories and registrations.`)) {
                              deleteMutation.mutate(ev.id);
                            }
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {events?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                    No events yet. Create one to get started.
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

export default EventsManager;
