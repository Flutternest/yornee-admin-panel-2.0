import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, CalendarDays } from "lucide-react";
import { format } from "date-fns";
import ImageUpload from "@/components/ImageUpload";

interface EventForm {
  name_fr: string;
  name_en: string;
  event_date: string;
  registration_deadline: string;
  is_active: boolean;
  image_url: string;
  description_fr: string;
  description_en: string;
  disclaimer_fr: string;
  disclaimer_en: string;
}

const emptyForm: EventForm = {
  name_fr: "",
  name_en: "",
  event_date: "",
  registration_deadline: "",
  is_active: true,
  image_url: "",
  description_fr: "",
  description_en: "",
  disclaimer_fr: "",
  disclaimer_en: "",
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

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.name_fr.trim() || !form.name_en.trim()) {
        throw new Error("Both French and English names are required.");
      }
      if (!form.event_date) throw new Error("Event date is required.");
      if (!form.registration_deadline) throw new Error("Registration deadline is required.");

      const payload = {
        name_fr: form.name_fr.trim(),
        name_en: form.name_en.trim(),
        event_date: form.event_date,
        registration_deadline: new Date(form.registration_deadline).toISOString(),
        is_active: form.is_active,
        image_url: form.image_url.trim() || null,
        description_fr: form.description_fr.trim() || null,
        description_en: form.description_en.trim() || null,
        disclaimer_fr: form.disclaimer_fr.trim() || null,
        disclaimer_en: form.disclaimer_en.trim() || null,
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

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (ev: NonNullable<typeof events>[number]) => {
    setEditingId(ev.id);
    const deadlineLocal = ev.registration_deadline
      ? new Date(ev.registration_deadline).toISOString().slice(0, 16)
      : "";
    setForm({
      name_fr: ev.name_fr,
      name_en: ev.name_en,
      event_date: ev.event_date,
      registration_deadline: deadlineLocal,
      is_active: ev.is_active,
      image_url: ev.image_url ?? "",
      description_fr: ev.description_fr ?? "",
      description_en: ev.description_en ?? "",
      disclaimer_fr: ev.disclaimer_fr ?? "",
      disclaimer_en: ev.disclaimer_en ?? "",
    });
    setDialogOpen(true);
  };

  const isDeadlinePassed = (deadline: string) => new Date(deadline) < new Date();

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

              {/* Dates */}
              <div className="space-y-1.5">
                <Label>Race Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={form.event_date}
                  onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Registration Deadline <span className="text-destructive">*</span></Label>
                <Input
                  type="datetime-local"
                  value={form.registration_deadline}
                  onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Once this deadline passes, the event will no longer appear on the registration page.
                </p>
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

              {/* Active toggle */}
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
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (FR)</TableHead>
                <TableHead>Race Date</TableHead>
                <TableHead>Registration Deadline</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events?.map((ev) => {
                const deadlinePassed = isDeadlinePassed(ev.registration_deadline);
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
                    <TableCell>
                      <span className={deadlinePassed ? "text-destructive text-sm" : "text-sm"}>
                        {format(new Date(ev.registration_deadline), "dd MMM yyyy, HH:mm")}
                        {deadlinePassed && " (closed)"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          ev.is_active && !deadlinePassed
                            ? "bg-accent text-accent-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {ev.is_active && !deadlinePassed ? "Open" : deadlinePassed ? "Closed" : "Inactive"}
                      </span>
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
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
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
