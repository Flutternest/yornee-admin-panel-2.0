import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader, QueryState } from "@/components/admin/PageHeader";
import { BookingStatusBadge } from "@/components/admin/BookingStatusBadge";
import { TableCard } from "@/components/admin/TableCard";
import { getBooking } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatDateTime, formatMoney, titleCase } from "@/lib/format";
import type { AdminBookingDetail, AdminBookingOperation } from "@/types/admin";
import { FlightServicingActions } from "@/pages/admin/FlightServicingActions";

const OPERATION_LABELS: Record<string, string> = {
  book: "Booking",
  cancel_preview: "Cancellation quote",
  cancel: "Cancellation",
  change_dates_preview: "Date-change quote",
  change_dates: "Date change",
  reissue_preview: "Flight-change quote",
  reissue: "Flight change",
  ptr_status: "Airline status check",
};

const CHARGE_STATUS: Record<string, string> = {
  pending_collection: "Awaiting collection",
  collected: "Collected",
  void: "Void",
};

const REFUND_STATUS: Record<string, string> = {
  pending_stripe: "Refund owed",
  succeeded: "Refunded",
  failed: "Failed",
  not_applicable: "Not applicable",
};

export default function BookingDetail() {
  const { type = "", id = "" } = useParams();
  const enabled = (type === "flight" || type === "hotel") && !!id;

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "booking", type, id],
    queryFn: () => getBooking(type, id),
    enabled,
  });

  const errorMessage = !enabled
    ? "Unknown booking type."
    : error instanceof ApiError
      ? error.message
      : error
        ? "Failed to load booking."
        : null;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="gap-2 -ml-2" asChild>
        <Link to="/admin/bookings">
          <ArrowLeft className="h-4 w-4" />
          Bookings
        </Link>
      </Button>

      <QueryState loading={isLoading} error={errorMessage}>
        {data && <BookingBody booking={data} />}
      </QueryState>
    </div>
  );
}

function BookingBody({ booking }: { booking: AdminBookingDetail }) {
  const title =
    booking.type === "hotel"
      ? displayValue(booking.summary.hotelName)
      : displayValue(booking.summary.airlineName ?? booking.summary.route);
  const currency = booking.money.currency;

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <PageHeader
          title={title}
          description={[
            titleCase(booking.provider),
            booking.bookingReference ? `Ref ${booking.bookingReference}` : null,
            booking.summary.pnr ? `PNR ${booking.summary.pnr}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={booking.status} />
          {booking.type === "flight" && <FlightServicingActions booking={booking} />}
          <Button variant="outline" size="sm" className="gap-2" asChild>
            <Link to={`/admin/trips/${booking.tripId}/bookings`}>
              Open group
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Fact label="Group" value={booking.tripName} />
        <Fact
          label="Member"
          value={[booking.userName, booking.userEmail].filter(Boolean).join(" · ") || "—"}
        />
        <Fact label="Created" value={formatDateTime(booking.createdAt)} />
        <Fact label="Updated" value={formatDateTime(booking.updatedAt)} />
      </div>

      <Card className="border border-border shadow-panel dark:shadow-none">
        <CardHeader>
          <CardTitle className="text-base">
            {booking.type === "hotel" ? "Stay" : "Itinerary"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {booking.type === "hotel" ? <HotelStay booking={booking} /> : <FlightStay booking={booking} />}
        </CardContent>
      </Card>

      <MoneySection booking={booking} currency={currency} />

      <LedgerTable
        title={booking.type === "flight" ? "Extra charges" : "Payments collected"}
        empty={
          booking.type === "flight"
            ? "No extra charges. A date change writes one after the airline finishes and returns a final fare difference."
            : "No charge rows for this booking."
        }
        note={
          booking.type === "flight"
            ? "Awaiting collection is the airline's final fare difference. Stripe has not charged the guest. A drifted fee on the change row means this amount is higher than they accepted."
            : booking.status === "confirmed" && booking.money.ledgerStarted === false
              ? "This stay was confirmed before charges were written to the ledger."
              : null
        }
        rows={booking.charges}
        statusLabels={CHARGE_STATUS}
      />
      <LedgerTable
        title="Refunds"
        empty={
          booking.type === "flight"
            ? "No refund rows yet. A void or refund writes one when the airline accepts the cancellation. Card settlement stays pending."
            : "No refund rows. A price drop or cancellation writes one when money is owed back."
        }
        rows={booking.refunds}
        statusLabels={REFUND_STATUS}
        showStripe
      />
      <Operations booking={booking} currency={currency} />

      {booking.passengers.length > 0 && <People booking={booking} />}

      <Expenses booking={booking} />

      <Collapsible>
        <Card className="border border-border shadow-panel dark:shadow-none">
          <div className="flex items-center justify-between gap-3 p-6">
            <CardTitle className="text-base">Stored provider payload</CardTitle>
            <CollapsibleTrigger asChild>
              <Button variant="outline" size="sm">
                Show JSON
              </Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent>
            <CardContent>
              <pre className="text-xs overflow-auto rounded-md bg-muted p-4 max-h-[480px]">
                {JSON.stringify(booking.providerPayload, null, 2)}
              </pre>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </>
  );
}

function HotelStay({ booking }: { booking: AdminBookingDetail }) {
  const summary = booking.summary;
  const ages = summary.childrenAges?.length ? ` (ages ${summary.childrenAges.join(", ")})` : "";
  const quote = summary.quote;
  const quoteCleared =
    (quote?.storedOptionCount ?? 0) === 0 && !quote?.hasCheckrateSnapshot && !quote?.selectedOptionId;
  return (
    <>
      <Field label="City" value={[summary.city, summary.address].filter(Boolean).join(" · ")} />
      <Field
        label="Dates"
        value={`${formatDate(summary.checkIn)} – ${formatDate(summary.checkOut)}`}
      />
      <Field
        label="Guests"
        value={`${summary.adults ?? 0} adults, ${summary.children ?? 0} children${ages}, ${summary.rooms ?? 0} rooms`}
      />
      <Field label="Room" value={summary.roomName} />
      <Field label="Board" value={summary.boardName} />
      <Field label="Lead guest" value={summary.holderName} />
      <Field label="Hotel code" value={summary.hotelCode} />
      <Field label="Provider status" value={summary.providerStatus} />
      <Field
        label="Pre-book quote"
        value={
          quoteCleared
            ? "Cleared after the stay was confirmed"
            : `${quote?.storedOptionCount ?? 0} stored options${quote?.checkrateAt ? `, rate checked ${formatDateTime(quote.checkrateAt)}` : ""}`
        }
      />
      {summary.cancelledAt && (
        <>
          <Field label="Cancelled" value={formatDateTime(summary.cancelledAt)} />
          <Field
            label="Cancellation fee"
            value={formatMoney(summary.cancellationFeeAmount, summary.cancellationRefundCurrency ?? booking.money.currency)}
          />
          <Field
            label="Cancellation refund"
            value={formatMoney(summary.cancellationRefundAmount, summary.cancellationRefundCurrency)}
          />
        </>
      )}
    </>
  );
}

function FlightStay({ booking }: { booking: AdminBookingDetail }) {
  const summary = booking.summary;
  const tickets = summary.ticketNumbers?.filter(Boolean) ?? [];
  return (
    <>
      <Field label="Route" value={summary.route?.replace(/-/g, " → ")} />
      <Field
        label="Dates"
        value={`${formatDate(summary.departureDate)}${summary.returnDate ? ` – ${formatDate(summary.returnDate)}` : ""}`}
      />
      <Field label="Journey" value={titleCase(summary.journeyType)} />
      <Field label="Cabin" value={summary.cabinClass} />
      <Field
        label="Passengers"
        value={`${summary.adults ?? 0} adults, ${summary.children ?? 0} children, ${summary.infants ?? 0} infants`}
      />
      <Field label="Fare" value={[summary.fareType, summary.validatingAirline].filter(Boolean).join(" · ")} />
      <Field label="Tickets" value={tickets.length ? tickets.join(", ") : null} />
      <Field label="Ticket deadline" value={summary.ticketTimeLimit ? formatDateTime(summary.ticketTimeLimit) : null} />
      <Field label="Fare validated" value={summary.fareValidatedAt ? formatDateTime(summary.fareValidatedAt) : null} />
      <Field label="Airline request" value={summary.activePtrId} />
      {summary.cancelledAt && (
        <>
          <Field label="Cancelled" value={formatDateTime(summary.cancelledAt)} />
          <Field
            label="Cancellation fee"
            value={formatMoney(summary.cancellationFeeAmount, summary.cancellationRefundCurrency ?? booking.money.currency)}
          />
          <Field
            label="Refund recorded"
            value={formatMoney(summary.cancellationRefundAmount, summary.cancellationRefundCurrency)}
          />
        </>
      )}
    </>
  );
}

function MoneySection({
  booking,
  currency,
}: {
  booking: AdminBookingDetail;
  currency?: string | null;
}) {
  const money = booking.money;
  const settlementCurrency = money.providerSettlementCurrency ?? currency;
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">Money</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MoneyCard
          label="Guest total"
          hint="Amount quoted to the guest"
          value={formatMoney(money.customerTotal, currency)}
        />
        {booking.type === "hotel" && (
          <MoneyCard
            label="Provider settlement"
            hint="Hotelbeds totalNet: what we owe them"
            value={formatMoney(money.providerSettlement, settlementCurrency)}
          />
        )}
        {(booking.type === "hotel" || booking.type === "flight") && (
          <>
            <MoneyCard
              label="Collected"
              hint={
                booking.type === "flight"
                  ? "Date-change amounts already charged"
                  : "Charges marked collected"
              }
              value={formatMoney(money.chargesCollected, currency)}
            />
            <MoneyCard
              label="Awaiting collection"
              hint={
                booking.type === "flight"
                  ? "Date-change amounts accepted, not charged in Stripe yet"
                  : undefined
              }
              value={formatMoney(money.chargesPending, currency)}
            />
            <MoneyCard
              label="Refunds owed"
              hint="Waiting on the payment provider. Not sent to the card yet."
              value={formatMoney(money.refundsPending, currency)}
            />
            <MoneyCard label="Refunds paid" value={formatMoney(money.refundsCompleted, currency)} />
          </>
        )}
      </div>
      {booking.type === "flight" && (money.lines?.length ?? 0) > 0 && (
        <Card className="border border-border shadow-panel dark:shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Fare lines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {money.lines?.map((line, index) => (
              <div key={`${line.label ?? "line"}-${index}`} className="flex justify-between gap-4">
                <span className="text-muted-foreground">{displayValue(line.label)}</span>
                <span>{formatMoney(line.amount, currency)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Operations({
  booking,
  currency,
}: {
  booking: AdminBookingDetail;
  currency?: string | null;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">Audit trail</h2>
      {booking.operations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No operations recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {booking.operations.map((operation) => (
            <OperationCard key={operation.id} operation={operation} currency={currency} />
          ))}
        </div>
      )}
    </div>
  );
}

function OperationCard({
  operation,
  currency,
}: {
  operation: AdminBookingOperation;
  currency?: string | null;
}) {
  const moneyCurrency = operation.currency ?? currency;
  const datesChanged =
    operation.checkInAfter &&
    (operation.checkInBefore !== operation.checkInAfter ||
      operation.checkOutBefore !== operation.checkOutAfter);
  return (
    <Card className="border border-border shadow-panel dark:shadow-none">
      <CardContent className="pt-5 space-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">
            {OPERATION_LABELS[operation.type] ?? titleCase(operation.type)}
          </span>
          <Badge variant="outline" className="border-0 bg-muted capitalize">
            {titleCase(operation.status)}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {formatDateTime(operation.createdAt)}
            {operation.completedAt ? ` · done ${formatDateTime(operation.completedAt)}` : ""}
          </span>
        </div>
        <p className="text-muted-foreground">
          {titleCase(operation.actorSource)} · {displayValue(operation.actorName)}
          {operation.provider ? ` · ${operation.provider}` : ""}
          {operation.path ? ` · ${titleCase(operation.path)}` : ""}
          {operation.ptrUniqueId ? ` · request ${operation.ptrUniqueId}` : ""}
          {operation.certainty ? ` · ${operation.certainty}` : ""}
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Mini label="Paid" value={formatMoney(operation.paidAmount, moneyCurrency)} />
          <Mini label="Before" value={formatMoney(operation.priceBefore, moneyCurrency)} />
          <Mini label="After" value={formatMoney(operation.priceAfter, moneyCurrency)} />
          <Mini label="Delta" value={formatMoney(operation.priceDelta, moneyCurrency)} />
          <Mini label="Fee" value={formatMoney(operation.feeAmount, moneyCurrency)} />
          <Mini label="Refund" value={formatMoney(operation.refundAmount, moneyCurrency)} />
        </div>
        {datesChanged && (
          <p>
            Dates {formatDate(operation.checkInBefore)} – {formatDate(operation.checkOutBefore)} →{" "}
            {formatDate(operation.checkInAfter)} – {formatDate(operation.checkOutAfter)}
          </p>
        )}
        {operation.feeDriftDetected && (
          <p className="text-amber-700 dark:text-amber-300">
            Fee drifted from the quote
            {operation.expectedFeeAmount != null
              ? ` (expected ${formatMoney(operation.expectedFeeAmount, moneyCurrency)})`
              : ""}
            .
          </p>
        )}
        {operation.errorMessage && operation.status !== "succeeded" && (
          <p className="text-red-700 dark:text-red-300">
            {operation.errorCode ? `${operation.errorCode}: ` : ""}
            {operation.errorMessage}
          </p>
        )}
        {operation.providerCancellationReference && (
          <p className="font-mono text-xs">Cancel ref {operation.providerCancellationReference}</p>
        )}
        {(operation.requestPayload != null || operation.providerResponse != null) && (
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="px-0">
                Request and airline response
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <pre className="text-xs overflow-auto rounded-md bg-muted p-3 max-h-64">
                {JSON.stringify(
                  { request: operation.requestPayload ?? null, response: operation.providerResponse ?? null },
                  null,
                  2,
                )}
              </pre>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}

function LedgerTable({
  title,
  empty,
  note,
  rows,
  statusLabels,
  showStripe = false,
}: {
  title: string;
  empty: string;
  note?: string | null;
  rows: AdminBookingDetail["charges"];
  statusLabels: Record<string, string>;
  showStripe?: boolean;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
                {showStripe && <TableHead>Stripe</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs whitespace-nowrap">{formatDateTime(row.createdAt)}</TableCell>
                  <TableCell>{formatMoney(row.amount, row.currency)}</TableCell>
                  <TableCell>{statusLabels[row.status] ?? titleCase(row.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{displayValue(row.notes)}</TableCell>
                  {showStripe && (
                    <TableCell className="font-mono text-xs">
                      {row.stripeRefundId || row.stripePaymentId || "—"}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </div>
  );
}

function People({ booking }: { booking: AdminBookingDetail }) {
  const flight = booking.type === "flight";
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">{flight ? "Passengers" : "Guests on the booking"}</h2>
      <TableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              {flight ? <TableHead>Ticket</TableHead> : <TableHead>Room</TableHead>}
              {flight && <TableHead>Passport</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {booking.passengers.map((person, index) => (
              <TableRow key={`${person.name ?? "guest"}-${index}`}>
                <TableCell>{displayValue(person.name)}</TableCell>
                <TableCell>{displayValue(person.type)}</TableCell>
                <TableCell>{displayValue(flight ? person.ticketNumber : person.room)}</TableCell>
                {flight && (
                  <TableCell className="text-xs">
                    {[person.passportNumber, person.passportExpiry ? `exp ${formatDate(person.passportExpiry)}` : null]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </div>
  );
}

function Expenses({ booking }: { booking: AdminBookingDetail }) {
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">Trip expense</h2>
      {booking.expenses.length === 0 ? (
        <p className="text-sm text-muted-foreground">No trip expense is linked to this booking.</p>
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {booking.expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    <Link
                      to={`/admin/trips/${booking.tripId}/expenses`}
                      className="font-medium text-primary hover:underline"
                    >
                      {expense.title}
                    </Link>
                  </TableCell>
                  <TableCell className="capitalize">{expense.category}</TableCell>
                  <TableCell className="capitalize">{expense.status}</TableCell>
                  <TableCell>{formatMoney(expense.amount, expense.currency)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(expense.updatedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border border-border shadow-panel dark:shadow-none">
      <CardContent className="pt-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-sm font-medium break-words">{value}</p>
      </CardContent>
    </Card>
  );
}

function MoneyCard({ label, hint, value }: { label: string; hint?: string; value: string }) {
  return (
    <Card className="border border-border shadow-panel dark:shadow-none">
      <CardContent className="pt-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-lg font-semibold">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1">{typeof value === "number" ? String(value) : displayValue(value)}</p>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  if (value === "—") return null;
  return (
    <p>
      <span className="text-muted-foreground">{label}: </span>
      {value}
    </p>
  );
}
