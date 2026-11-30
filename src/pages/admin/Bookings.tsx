import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader, QueryState } from "@/components/admin/PageHeader";
import { TablePagination } from "@/components/admin/TablePagination";
import { TableCard } from "@/components/admin/TableCard";
import { BookingStatusBadge } from "@/components/admin/BookingStatusBadge";
import { listBookings } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatDateTime, formatMoney, toEndIso, toStartIso } from "@/lib/format";
import {
  BOOKING_STATUSES,
  type AdminBooking,
  type BookingStatus,
  type BookingTypeFilter,
} from "@/types/admin";

const PAGE_SIZE = 20;

function bookingDetail(booking: AdminBooking) {
  if (booking.type === "flight") {
    return [
      displayValue(booking.airlineName),
      booking.route?.replace(/-/g, " → ") ?? "—",
      `${formatDate(booking.departureDate)}${booking.returnDate ? ` – ${formatDate(booking.returnDate)}` : ""}`,
      booking.pnr ? `PNR ${booking.pnr}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  return [
    displayValue(booking.hotelName),
    displayValue(booking.city),
    `${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}`,
  ].join(" · ");
}

function bookingAmount(booking: AdminBooking) {
  return formatMoney(booking.type === "hotel" ? booking.total : booking.price);
}

export function BookingsView({ tripId }: { tripId?: string }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [type, setType] = useState<BookingTypeFilter>("all");
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "bookings", tripId, page, type, status, search, createdFrom, createdTo],
    queryFn: () =>
      listBookings({
        page,
        pageSize: PAGE_SIZE,
        type: type === "all" ? undefined : type,
        tripId,
        status: status === "all" ? undefined : status,
        search: search || undefined,
        createdFrom: toStartIso(createdFrom),
        createdTo: toEndIso(createdTo),
      }),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load bookings." : null;

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      {!tripId && (
        <PageHeader
          title="Bookings"
          description="Flight and hotel bookings across all groups"
        />
      )}

      <form onSubmit={handleSearch} className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search reference, PNR, route, or hotel…"
            className="pl-9 bg-input-fill"
          />
        </div>
        <Select
          value={type}
          onValueChange={(value) => {
            setType(value as BookingTypeFilter);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full lg:w-36 bg-input-fill">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="flights">Flights</SelectItem>
            <SelectItem value="hotels">Hotels</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full lg:w-48 bg-input-fill">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {BOOKING_STATUSES.map((item) => (
              <SelectItem key={item} value={item}>
                {item.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={createdFrom}
          onChange={(event) => {
            setCreatedFrom(event.target.value);
            setPage(1);
          }}
          className="w-full lg:w-40 bg-input-fill"
        />
        <Input
          type="date"
          value={createdTo}
          onChange={(event) => {
            setCreatedTo(event.target.value);
            setPage(1);
          }}
          className="w-full lg:w-40 bg-input-fill"
        />
      </form>

      <QueryState
        loading={isLoading}
        error={errorMessage}
        empty={!data?.data?.length}
        emptyMessage="No bookings match these filters."
      >
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                {!tripId && <TableHead>Group</TableHead>}
                <TableHead>Details</TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((booking) => (
                <TableRow
                  key={`${booking.type}-${booking.id}`}
                  className="cursor-pointer"
                  onClick={() => navigate(`/admin/bookings/${booking.type}/${booking.id}`)}
                >
                  <TableCell>
                    <Badge variant="outline" className="capitalize border-0 bg-muted">
                      {booking.type}
                    </Badge>
                  </TableCell>
                  {!tripId && (
                    <TableCell>
                      <Link
                        to={`/admin/trips/${booking.tripId}/bookings`}
                        className="font-medium text-primary hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {displayValue(booking.tripName)}
                      </Link>
                    </TableCell>
                  )}
                  <TableCell className="max-w-sm text-sm">{bookingDetail(booking)}</TableCell>
                  <TableCell>{displayValue(booking.userName)}</TableCell>
                  <TableCell>
                    <BookingStatusBadge status={booking.status as BookingStatus} />
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {displayValue(booking.bookingReference)}
                  </TableCell>
                  <TableCell>{bookingAmount(booking)}</TableCell>
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {formatDateTime(booking.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>

        {data?.meta && <TablePagination meta={data.meta} onPageChange={setPage} />}
      </QueryState>
    </div>
  );
}

export default function Bookings() {
  return <BookingsView />;
}
