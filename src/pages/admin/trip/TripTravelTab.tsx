import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QueryState } from "@/components/admin/PageHeader";
import { TableCard } from "@/components/admin/TableCard";
import { getTripTravel } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatDateTime } from "@/lib/format";
import { memberName } from "@/lib/members";
import type { TripDetailContext } from "@/pages/admin/TripDetail";

function channelLabel(channel?: string | null) {
  if (channel === "ai_dm") return "Yori DM";
  if (channel === "group") return "Group";
  return displayValue(channel);
}

function requestedBy(
  members: TripDetailContext["trip"]["members"],
  name?: string | null,
  userId?: string | null
) {
  if (name) return name;
  return memberName(members, userId);
}

export default function TripTravelTab() {
  const { trip } = useOutletContext<TripDetailContext>();

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "trip", trip.id, "travel"],
    queryFn: () => getTripTravel(trip.id),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load travel searches." : null;

  const flights = data?.flightSearches ?? [];
  const hotels = data?.hotelSearches ?? [];

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        Flight and hotel searches for this group only. One row per search card. Bookings are on
        the Bookings tab.
      </p>

      <QueryState loading={isLoading} error={errorMessage}>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Flight searches</h2>
          <QueryState empty={!flights.length} emptyMessage="No flight searches for this group.">
            <TableCard>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Route</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Requested by</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {flights.map((search, index) => (
                    <TableRow key={search.id ?? `flight-${index}`}>
                      <TableCell className="font-medium">
                        {displayValue(search.origin)} → {displayValue(search.destination)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {search.dates ||
                          `${formatDate(search.departureDate)}${
                            search.returnDate ? ` – ${formatDate(search.returnDate)}` : ""
                          }`}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-0 bg-muted">
                          {channelLabel(search.channel)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {requestedBy(
                          trip.members,
                          search.requestedByName ?? search.userName,
                          search.requestedById ?? search.userId
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {formatDateTime(search.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableCard>
          </QueryState>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Hotel searches</h2>
          <QueryState empty={!hotels.length} emptyMessage="No hotel searches for this group.">
            <TableCard>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Location</TableHead>
                    <TableHead>Stay</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Requested by</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hotels.map((search, index) => (
                    <TableRow key={search.id ?? `hotel-${index}`}>
                      <TableCell className="font-medium">{displayValue(search.location)}</TableCell>
                      <TableCell className="text-sm">
                        {formatDate(search.checkIn)} – {formatDate(search.checkOut)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-0 bg-muted">
                          {channelLabel(search.channel)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {requestedBy(
                          trip.members,
                          search.requestedByName ?? search.userName,
                          search.requestedById ?? search.userId
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {formatDateTime(search.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableCard>
          </QueryState>
        </section>
      </QueryState>
    </div>
  );
}
