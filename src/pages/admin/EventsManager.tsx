import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, CalendarDays } from "lucide-react";
import { format } from "date-fns";

interface EventForm {
  name_fr: string;
  name_en: string;
  event_date: string;
  registration_deadline: string;
  is_active: boolean;
}

const emptyForm: EventForm = {
  name_fr: "",
  name_en: "",
  event_date: "",
  registration_deadline: "",
  is_active: true,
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
        // datetime-local gives "YYYY-MM-DDTHH:mm", convert to ISO with Z offset
        registration_deadline: new Date(form.registration_deadline).toISOString(),
        is_active: form.is_active,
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
    // Convert stored ISO deadline back to datetime-local format (YYYY-MM-DDTHH:mm)
    const deadlineLocal = ev.registration_deadline
      ? new Date(ev.registration_deadline).toISOString().slice(0, 16)
      : "";
    setForm({
      name_fr: ev.name_fr,
      name_en: ev.name_en,
      event_date: ev.event_date,
      registration_deadline: deadlineLocal,
      is_active: ev.is_active,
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
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Event" : "Add Event"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-1">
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
                    <TableCell className="font-medium">{ev.name_en}</TableCell>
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
