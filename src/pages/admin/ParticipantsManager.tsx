import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { User } from "lucide-react";
import RegistrationDetailDialog from "@/components/RegistrationDetailDialog";

type ParticipantRow = {
  id: string;
  first_name: string;
  last_name: string;
  race_categories?: { name_en: string | null } | null;
  bib_number: string;
  registrations?: {
    id: string;
    event_id: string;
    events?: { name_en: string | null } | null;
  } | null;
};

const ParticipantsManager = () => {
  const [filterEventId, setFilterEventId] = useState<string>("all");
  const [selectedRegistrationId, setSelectedRegistrationId] = useState<string | null>(null);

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

  const { data: participants, isLoading } = useQuery({
    queryKey: ["participants_flat"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registration_participants")
        .select(
          `
          id,
          first_name,
          last_name,
          race_categories(name_en),
          bib_number,
          registrations!inner(
            id,
            event_id,
            events(name_en)
          )
        `
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data ?? []) as unknown as ParticipantRow[];
    },
  });

  const filtered = useMemo(() => {
    if (!participants) return [];
    if (filterEventId === "all") return participants;
    return participants.filter((p) => p.registrations?.event_id === filterEventId);
  }, [participants, filterEventId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Participants</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} participant{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Select value={filterEventId} onValueChange={setFilterEventId}>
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
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          Loading participants...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border border-dashed border-border rounded-xl text-center">
          <User className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No participants yet</p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            {filterEventId !== "all" ? "No participants for this event." : "Participants appear here after registrations are created."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold text-foreground">Event</TableHead>
                  <TableHead className="font-semibold text-foreground">Name</TableHead>
                  <TableHead className="font-semibold text-foreground">Category</TableHead>
                  <TableHead className="font-semibold text-foreground">Registration ID</TableHead>
                  <TableHead className="font-semibold text-foreground w-28 text-center">BIB #</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => {
                  const regId = p.registrations?.id;
                  return (
                    <TableRow
                      key={p.id}
                      className="hover:bg-muted/30 cursor-pointer"
                      onClick={() => regId && setSelectedRegistrationId(regId)}
                    >
                      <TableCell className="text-sm text-muted-foreground">
                        {p.registrations?.events?.name_en ?? "—"}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {p.first_name} {p.last_name}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.race_categories?.name_en ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {regId ?? "—"}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        {p.bib_number ?? "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <RegistrationDetailDialog
        registrationId={selectedRegistrationId}
        open={!!selectedRegistrationId}
        onOpenChange={(open) => {
          if (!open) setSelectedRegistrationId(null);
        }}
      />
    </div>
  );
};

export default ParticipantsManager;

