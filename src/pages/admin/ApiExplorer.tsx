import { useQueries } from "@tanstack/react-query";
import { PageHeader, QueryState } from "@/components/admin/PageHeader";
import {
  getDashboardStats,
  getTrip,
  getTripExpenses,
  getTripItinerary,
  getTripTravel,
  listAiResponses,
  listBookings,
  listTripMessages,
  listTrips,
  listUsers,
} from "@/lib/admin-api";
import { ApiError } from "@/lib/api";

function JsonBlock({ title, data, error }: { title: string; data?: unknown; error?: unknown }) {
  const errorMessage =
    error instanceof ApiError
      ? `${error.message} (${error.status})`
      : error
        ? String(error)
        : null;

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {errorMessage ? (
        <pre className="text-xs rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive overflow-auto">
          {errorMessage}
        </pre>
      ) : (
        <pre className="text-xs rounded-lg border border-border bg-muted/40 p-4 overflow-auto max-h-[480px]">
          {data !== undefined ? JSON.stringify(data, null, 2) : "Loading…"}
        </pre>
      )}
    </section>
  );
}

export default function ApiExplorer() {
  const [stats, users, trips, bookings] = useQueries({
    queries: [
      { queryKey: ["api-explorer", "stats"], queryFn: getDashboardStats },
      {
        queryKey: ["api-explorer", "users"],
        queryFn: () => listUsers({ page: 1, pageSize: 3 }),
      },
      {
        queryKey: ["api-explorer", "trips"],
        queryFn: () => listTrips({ page: 1, pageSize: 3 }),
      },
      {
        queryKey: ["api-explorer", "bookings"],
        queryFn: () => listBookings({ page: 1, pageSize: 3 }),
      },
    ],
  });

  const firstTripId = trips.data?.data[0]?.id;

  const [tripDetail, messages, itinerary, expenses, travel, aiList] = useQueries({
    queries: [
      {
        queryKey: ["api-explorer", "trip", firstTripId],
        queryFn: () => getTrip(firstTripId!),
        enabled: !!firstTripId,
      },
      {
        queryKey: ["api-explorer", "messages", firstTripId],
        queryFn: () => listTripMessages(firstTripId!, { page: 1, pageSize: 3 }),
        enabled: !!firstTripId,
      },
      {
        queryKey: ["api-explorer", "itinerary", firstTripId],
        queryFn: () => getTripItinerary(firstTripId!),
        enabled: !!firstTripId,
      },
      {
        queryKey: ["api-explorer", "expenses", firstTripId],
        queryFn: () => getTripExpenses(firstTripId!),
        enabled: !!firstTripId,
      },
      {
        queryKey: ["api-explorer", "travel", firstTripId],
        queryFn: () => getTripTravel(firstTripId!),
        enabled: !!firstTripId,
      },
      {
        queryKey: ["api-explorer", "ai-list", firstTripId],
        queryFn: () => listAiResponses(firstTripId!, { page: 1, pageSize: 3 }),
        enabled: !!firstTripId,
      },
    ],
  });

  const loading = stats.isLoading || users.isLoading || trips.isLoading || bookings.isLoading;
  const skipped = { note: "No trip id available from groups list" };

  return (
    <div className="space-y-8">
      <PageHeader
        title="API responses"
        description="Raw JSON from each admin endpoint (staging). Use this to decide how to display data in the panel."
      />

      <QueryState loading={loading}>
        <div className="space-y-8">
          <JsonBlock title="GET /admin/dashboard/stats" data={stats.data} error={stats.error} />
          <JsonBlock title="GET /admin/users?page=1&pageSize=3" data={users.data} error={users.error} />
          <JsonBlock title="GET /admin/trips?page=1&pageSize=3" data={trips.data} error={trips.error} />
          <JsonBlock title="GET /admin/bookings?page=1&pageSize=3" data={bookings.data} error={bookings.error} />
          <JsonBlock
            title={firstTripId ? `GET /admin/trips/${firstTripId}` : "GET /admin/trips/{id} — skipped (no groups)"}
            data={firstTripId ? tripDetail.data : skipped}
            error={firstTripId ? tripDetail.error : undefined}
          />
          <JsonBlock
            title={
              firstTripId
                ? `GET /admin/trips/${firstTripId}/messages?page=1&pageSize=3`
                : "GET /admin/trips/{id}/messages — skipped"
            }
            data={firstTripId ? messages.data : skipped}
            error={firstTripId ? messages.error : undefined}
          />
          <JsonBlock
            title={
              firstTripId ? `GET /admin/trips/${firstTripId}/itinerary` : "GET /admin/trips/{id}/itinerary — skipped"
            }
            data={firstTripId ? itinerary.data : skipped}
            error={firstTripId ? itinerary.error : undefined}
          />
          <JsonBlock
            title={
              firstTripId ? `GET /admin/trips/${firstTripId}/expenses` : "GET /admin/trips/{id}/expenses — skipped"
            }
            data={firstTripId ? expenses.data : skipped}
            error={firstTripId ? expenses.error : undefined}
          />
          <JsonBlock
            title={firstTripId ? `GET /admin/trips/${firstTripId}/travel` : "GET /admin/trips/{id}/travel — skipped"}
            data={firstTripId ? travel.data : skipped}
            error={firstTripId ? travel.error : undefined}
          />
          <JsonBlock
            title={
              firstTripId
                ? `GET /admin/trips/${firstTripId}/ai-responses?page=1&pageSize=3`
                : "GET /admin/trips/{tripId}/ai-responses — skipped"
            }
            data={firstTripId ? aiList.data : skipped}
            error={firstTripId ? aiList.error : undefined}
          />
        </div>
      </QueryState>
    </div>
  );
}
