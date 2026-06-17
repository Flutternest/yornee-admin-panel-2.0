import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { User, Download, Send, Loader2 } from "lucide-react";
import RegistrationDetailDialog from "@/components/RegistrationDetailDialog";
import {
  downloadParticipantBibPdf,
  resendParticipantConfirmationEmail,
} from "@/lib/participantActions";
import { COMPLETED_REGISTRATION_STATUSES } from "@/lib/registrationStatus";

type ParticipantRow = {
  id: string;
  first_name: string;
  last_name: string;
  confirmation_email_sent_at: string | null;
  race_categories?: { name_en: string | null; name_fr: string | null } | null;
  bib_number: number | string | null;
  registrations?: {
    id: string;
    event_id: string;
    events?: { name_en: string | null; name_fr: string | null } | null;
  } | null;
};

const ParticipantsManager = () => {
  const queryClient = useQueryClient();
  const [filterEventId, setFilterEventId] = useState<string>("all");
  const [selectedRegistrationId, setSelectedRegistrationId] = useState<string | null>(null);
  const [pdfLoadingId, setPdfLoadingId] = useState<string | null>(null);
  const [emailLoadingId, setEmailLoadingId] = useState<string | null>(null);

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
          confirmation_email_sent_at,
          race_categories(name_en, name_fr),
          bib_number,
          registrations!inner(
            id,
            event_id,
            status,
            events(name_en, name_fr)
          )
        `,
        )
        .in("registrations.status", [...COMPLETED_REGISTRATION_STATUSES])
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data ?? []) as unknown as ParticipantRow[];
    },
  });

  const filtered = useMemo(() => {
    if (!participants) return [];
    let list =
      filterEventId === "all"
        ? participants
        : participants.filter((p) => p.registrations?.event_id === filterEventId);
    list = [...list].sort((a, b) => {
      const ba =
        a.bib_number == null || a.bib_number === ""
          ? null
          : Number(a.bib_number);
      const bb =
        b.bib_number == null || b.bib_number === ""
          ? null
          : Number(b.bib_number);
      if (ba == null && bb == null) return 0;
      if (ba == null) return 1;
      if (bb == null) return -1;
      if (Number.isNaN(ba) && Number.isNaN(bb)) return 0;
      if (Number.isNaN(ba)) return 1;
      if (Number.isNaN(bb)) return -1;
      return bb - ba; // descending: highest BIB first
    });
    return list;
  }, [participants, filterEventId]);

  const handleDownloadPdf = async (
    e: React.MouseEvent,
    participantId: string,
    bib: number | string | null,
  ) => {
    e.stopPropagation();
    setPdfLoadingId(participantId);
    try {
      await downloadParticipantBibPdf(participantId, bib);
    } catch (err) {
      console.error(err);
    } finally {
      setPdfLoadingId(null);
    }
  };

  const handleResendEmail = async (
    e: React.MouseEvent,
    registrationId: string,
    participantId: string,
  ) => {
    e.stopPropagation();
    setEmailLoadingId(participantId);
    try {
      const ok = await resendParticipantConfirmationEmail(registrationId, participantId);
      if (ok) {
        await queryClient.invalidateQueries({ queryKey: ["participants_flat"] });
        await queryClient.invalidateQueries({ queryKey: ["registration_detail", registrationId] });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEmailLoadingId(null);
    }
  };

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
                  {ev.name_fr || ev.name_en}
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
            {filterEventId !== "all"
              ? "No completed participants for this event."
              : "Only confirmed registrations appear here."}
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
                  <TableHead className="font-semibold text-foreground w-24 text-center">BIB #</TableHead>
                  <TableHead className="font-semibold text-foreground w-28 text-center">Email</TableHead>
                  <TableHead className="font-semibold text-foreground w-40 text-right">Actions</TableHead>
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
                        {p.registrations?.events?.name_fr ??
                          p.registrations?.events?.name_en ??
                          "—"}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {p.first_name} {p.last_name}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.race_categories?.name_fr ?? p.race_categories?.name_en ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground max-w-[140px] truncate">
                        {regId ?? "—"}
                      </TableCell>
                      <TableCell className="text-center font-semibold tabular-nums">
                        {p.bib_number ?? "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        {p.confirmation_email_sent_at ? (
                          <span className="text-xs text-green-700 font-medium">Sent</span>
                        ) : (
                          <span className="text-xs text-amber-700 font-medium">Not sent</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div
                          className="flex justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            title="Download BIB PDF"
                            disabled={pdfLoadingId === p.id}
                            onClick={(e) => handleDownloadPdf(e, p.id, p.bib_number)}
                          >
                            {pdfLoadingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          {regId && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon"
                              className="h-8 w-8"
                              title="Resend confirmation email with PDF"
                              disabled={emailLoadingId === p.id}
                              onClick={(e) => handleResendEmail(e, regId, p.id)}
                            >
                              {emailLoadingId === p.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          )}
                        </div>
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
