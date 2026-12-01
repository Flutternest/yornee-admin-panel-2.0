import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import {
  confirmFlightCancel,
  confirmFlightChange,
  previewFlightCancel,
  previewFlightChange,
  refreshFlightServicing,
  type FlightReissueSegmentInput,
} from "@/lib/admin-api";
import { formatMoney } from "@/lib/format";
import type { AdminBookingDetail } from "@/types/admin";

const EMPTY_SEGMENT: FlightReissueSegmentInput = {
  airportOriginCode: "",
  airportDestinationCode: "",
  cabinPreference: "Y",
  departureDate: "",
  airlineCode: "",
  flightNumber: "",
};

const ACTIONABLE = new Set(["held", "ticketing_failed", "confirmed", "cancelling", "changing"]);

export function FlightServicingActions({ booking }: { booking: AdminBookingDetail }) {
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [segments, setSegments] = useState<FlightReissueSegmentInput[]>([{ ...EMPTY_SEGMENT }]);

  const refreshBooking = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "booking", "flight", booking.id] });

  const fail = (error: unknown) => {
    toast.error(error instanceof ApiError ? error.message : "The airline request failed.");
  };

  const cancelPreview = useMutation({
    mutationFn: () => previewFlightCancel(booking.id),
    onSuccess: (data) => setPreview(data),
    onError: fail,
  });

  const cancelConfirm = useMutation({
    mutationFn: () => {
      const fee = moneyAmount(preview?.cancellationFee);
      const certainty = stringOf(recordOf(preview?.refundEstimate)?.certainty);
      return confirmFlightCancel(booking.id, {
        quoteId: String(preview?.quoteId ?? ""),
        acceptFee: (fee ?? 0) > 0 || certainty === "unknown" ? true : undefined,
        expectedFeeAmount: fee ?? undefined,
      });
    },
    onSuccess: (data) => {
      toast.success(stringOf(data.message) ?? "Cancellation submitted.");
      setCancelOpen(false);
      setPreview(null);
      refreshBooking();
    },
    onError: fail,
  });

  const changePreview = useMutation({
    mutationFn: () => previewFlightChange(booking.id, segments),
    onSuccess: (data) => setPreview(data),
    onError: fail,
  });

  const changeConfirm = useMutation({
    mutationFn: () => {
      const fee = moneyAmount(preview?.fee);
      const certainty = stringOf(recordOf(preview?.refundEstimate)?.certainty);
      return confirmFlightChange(booking.id, {
        quoteId: String(preview?.quoteId ?? ""),
        segments,
        acceptPriceChange: (fee ?? 0) > 0 || certainty === "unknown" || fee == null ? true : undefined,
        expectedFeeAmount: fee ?? undefined,
      });
    },
    onSuccess: (data) => {
      toast.success(stringOf(data.message) ?? "Date change submitted.");
      setChangeOpen(false);
      setPreview(null);
      refreshBooking();
    },
    onError: fail,
  });

  const servicing = useMutation({
    mutationFn: () => refreshFlightServicing(booking.id),
    onSuccess: (data) => {
      toast.success(stringOf(data.message) ?? "Airline status updated.");
      refreshBooking();
    },
    onError: fail,
  });

  if (!ACTIONABLE.has(booking.status)) return null;

  const busy =
    cancelPreview.isPending ||
    cancelConfirm.isPending ||
    changePreview.isPending ||
    changeConfirm.isPending ||
    servicing.isPending;
  const inProgress = booking.status === "cancelling" || booking.status === "changing";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {!inProgress && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setPreview(null);
              setCancelOpen(true);
              cancelPreview.mutate();
            }}
          >
            Cancel booking
          </Button>
        )}
        {booking.status === "confirmed" && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setPreview(null);
              setSegments([
                {
                  ...EMPTY_SEGMENT,
                  airportOriginCode: booking.summary.origin ?? "",
                  airportDestinationCode: booking.summary.destination ?? "",
                  departureDate: booking.summary.departureDate ?? "",
                },
              ]);
              setChangeOpen(true);
            }}
          >
            Change flights
          </Button>
        )}
        {(inProgress || booking.summary.activePtrId) && (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => servicing.mutate()}>
            {servicing.isPending ? "Checking airline…" : "Check airline status"}
          </Button>
        )}
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel flight</DialogTitle>
            <DialogDescription>
              This asks the airline for a hold release, a void, or a refund, then shows the fee before anything is submitted.
            </DialogDescription>
          </DialogHeader>
          <QuotePreview preview={preview} loading={cancelPreview.isPending} kind="cancel" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Close
            </Button>
            {preview?.cancellable === true && (
              <Button disabled={busy} onClick={() => cancelConfirm.mutate()}>
                {cancelConfirm.isPending ? "Submitting…" : "Confirm cancel"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={changeOpen} onOpenChange={setChangeOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Change flights</DialogTitle>
            <DialogDescription>
              The airline needs the new flight itself: airports, date, airline code, flight number, and cabin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[50vh] overflow-auto">
            {segments.map((segment, index) => (
              <div key={index} className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="From"
                  value={segment.airportOriginCode}
                  onChange={(event) => updateSegment(index, "airportOriginCode", event.target.value.toUpperCase())}
                />
                <Input
                  placeholder="To"
                  value={segment.airportDestinationCode}
                  onChange={(event) => updateSegment(index, "airportDestinationCode", event.target.value.toUpperCase())}
                />
                <Input
                  type="date"
                  value={segment.departureDate}
                  onChange={(event) => updateSegment(index, "departureDate", event.target.value)}
                />
                <Input
                  placeholder="Airline"
                  value={segment.airlineCode}
                  onChange={(event) => updateSegment(index, "airlineCode", event.target.value.toUpperCase())}
                />
                <Input
                  placeholder="Flight number"
                  value={segment.flightNumber}
                  onChange={(event) => updateSegment(index, "flightNumber", event.target.value)}
                />
                <Input
                  placeholder="Cabin Y / S / C / F"
                  value={segment.cabinPreference}
                  onChange={(event) => updateSegment(index, "cabinPreference", event.target.value.toUpperCase())}
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSegments((current) => [...current, { ...EMPTY_SEGMENT }])}
            >
              Add segment
            </Button>
          </div>
          <QuotePreview preview={preview} loading={changePreview.isPending} kind="change" />
          <DialogFooter>
            <Button variant="outline" onClick={() => changePreview.mutate()} disabled={busy}>
              {changePreview.isPending ? "Quoting…" : "Get quote"}
            </Button>
            {preview?.modifiable === true && (
              <Button disabled={busy} onClick={() => changeConfirm.mutate()}>
                {changeConfirm.isPending ? "Submitting…" : "Confirm change"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  function updateSegment(index: number, key: keyof FlightReissueSegmentInput, value: string) {
    setSegments((current) => current.map((segment, i) => (i === index ? { ...segment, [key]: value } : segment)));
    setPreview(null);
  }
}

function QuotePreview({
  preview,
  loading,
  kind,
}: {
  preview: Record<string, unknown> | null;
  loading: boolean;
  kind: "cancel" | "change";
}) {
  if (loading && !preview) return <p className="text-sm text-muted-foreground">Asking the airline…</p>;
  if (!preview) return null;
  const fee = kind === "cancel" ? preview.cancellationFee : preview.fee;
  const refund = preview.refundEstimate;
  return (
    <div className="space-y-1 text-sm">
      <p>{stringOf(preview.message)}</p>
      {preview.path != null && <p className="text-muted-foreground">Path: {String(preview.path)}</p>}
      <p>Fee: {formatMoney(moneyAmount(fee), stringOf(preview.currency))}</p>
      <p>
        Refund: {formatMoney(moneyAmount(refund), stringOf(preview.currency))}
        {stringOf(recordOf(refund)?.certainty) ? ` (${stringOf(recordOf(refund)?.certainty)})` : ""}
      </p>
      {Array.isArray(preview.policyNotes) &&
        preview.policyNotes.map((note) => (
          <p key={String(note)} className="text-muted-foreground">
            {String(note)}
          </p>
        ))}
    </div>
  );
}

function recordOf(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function stringOf(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function moneyAmount(value: unknown): number | null {
  const amount = recordOf(value)?.amount;
  return typeof amount === "number" ? amount : null;
}
