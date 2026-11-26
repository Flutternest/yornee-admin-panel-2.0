import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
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
import { TripStatusBadge } from "@/components/admin/TripStatusBadge";
import { listTrips } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatDateTime } from "@/lib/format";
import type { TripStatus } from "@/types/admin";

const PAGE_SIZE = 20;

export default function Trips() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<string>("all");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "trips", page, search, status],
    queryFn: () =>
      listTrips({
        page,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        status: status === "all" ? undefined : (status as TripStatus),
      }),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load trips." : null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Groups" description="All groups across the platform. Status includes planning as its own state." />

      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row sm:items-center max-w-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search group, destination, or creator…"
            className="pl-9 bg-input-fill"
          />
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44 bg-input-fill">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="planning">Planning</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </form>

      <QueryState
        loading={isLoading}
        error={errorMessage}
        empty={!data?.data.length}
        emptyMessage="No groups match your search."
      >
        <div className="rounded-lg border border-border bg-card shadow-panel dark:shadow-none overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Created by</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell>
                    <Link
                      to={`/admin/trips/${trip.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {trip.name}
                    </Link>
                  </TableCell>
                  <TableCell>{displayValue(trip.destinationName)}</TableCell>
                  <TableCell>
                    <TripStatusBadge status={trip.status} />
                  </TableCell>
                  <TableCell>{trip.memberCount}</TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {displayValue(trip.createdByName)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatDateTime(trip.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {data?.meta && (
          <TablePagination meta={data.meta} onPageChange={setPage} />
        )}
      </QueryState>
    </div>
  );
}
