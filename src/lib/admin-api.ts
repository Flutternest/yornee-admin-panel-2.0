import { ApiError, apiRequest } from "@/lib/api";
import type {
  AdminAiResponseDetail,
  AdminAiResponseListItem,
  AdminBooking,
  AdminBookingDetail,
  AdminExpense,
  AdminItineraryDay,
  AdminTripDetail,
  AdminTripExpenses,
  AdminTripItinerary,
  AdminTripListItem,
  AdminTripMessage,
  AdminTripTravel,
  AdminUser,
  DashboardStats,
  ListAiResponsesParams,
  ListBookingsParams,
  ListTripMessagesParams,
  ListTripsParams,
  ListUsersParams,
  PaginatedResponse,
} from "@/types/admin";

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

// /admin/dashboard/stats returns stale counts, so totals come from the list endpoints.
export async function getDashboardStats(): Promise<DashboardStats> {
  const [users, trips, admins] = await Promise.all([
    listUsers({ page: 1, pageSize: 1 }),
    listTrips({ page: 1, pageSize: 1 }),
    listUsers({ page: 1, pageSize: 100, isAdmin: true }),
  ]);

  // The server may ignore the isAdmin filter; only trust meta.total when every row is an admin.
  const adminRows = admins.data.filter((user) => user.isAdmin).length;
  const totalAdmins = adminRows === admins.data.length ? admins.meta.total : adminRows;

  return {
    totalUsers: users.meta.total,
    totalTrips: trips.meta.total,
    totalAdmins,
  };
}

export function listUsers(params: ListUsersParams = {}) {
  return apiRequest<PaginatedResponse<AdminUser>>("/admin/users", { params });
}

export function listTrips(params: ListTripsParams = {}) {
  return apiRequest<PaginatedResponse<AdminTripListItem>>("/admin/trips", { params });
}

export function getTrip(id: string) {
  return apiRequest<AdminTripDetail>(`/admin/trips/${id}`);
}

export function listAiResponses(tripId: string, params: ListAiResponsesParams = {}) {
  return apiRequest<PaginatedResponse<AdminAiResponseListItem>>(
    `/admin/trips/${tripId}/ai-responses`,
    { params }
  );
}

export function getAiResponse(tripId: string, id: string) {
  return apiRequest<AdminAiResponseDetail>(`/admin/trips/${tripId}/ai-responses/${id}`);
}

export function listTripMessages(tripId: string, params: ListTripMessagesParams = {}) {
  return apiRequest<PaginatedResponse<AdminTripMessage>>(`/admin/trips/${tripId}/messages`, {
    params,
  });
}

export async function getTripItinerary(tripId: string): Promise<AdminTripItinerary> {
  const payload = await apiRequest<unknown>(`/admin/trips/${tripId}/itinerary`);
  if (Array.isArray(payload)) {
    return { days: payload as AdminItineraryDay[] };
  }
  const record = asRecord(payload);
  return { days: asArray<AdminItineraryDay>(record?.days) };
}

export async function getTripExpenses(
  tripId: string,
  params: { viewCurrency?: string } = {}
): Promise<AdminTripExpenses> {
  const payload = await apiRequest<unknown>(`/admin/trips/${tripId}/expenses`, { params });
  if (Array.isArray(payload)) {
    const expenses = payload as AdminExpense[];
    return { expenses, viewCurrency: expenses[0]?.viewCurrency };
  }
  const record = asRecord(payload);
  const expenses = asArray<AdminExpense>(record?.expenses ?? record?.data);
  return {
    expenses,
    viewCurrency: (record?.viewCurrency as string | undefined) ?? expenses[0]?.viewCurrency,
  };
}

export async function getTripTravel(tripId: string): Promise<AdminTripTravel> {
  const payload = await apiRequest<unknown>(`/admin/trips/${tripId}/travel`);
  const record = asRecord(payload);
  return {
    flightSearches: asArray(record?.flightSearches ?? record?.flight_searches),
    hotelSearches: asArray(record?.hotelSearches ?? record?.hotel_searches),
  };
}

function normalizeBookings(payload: unknown): PaginatedResponse<AdminBooking> {
  if (Array.isArray(payload)) {
    return {
      data: payload as AdminBooking[],
      meta: {
        page: 1,
        pageSize: payload.length,
        total: payload.length,
        totalPages: payload.length > 0 ? 1 : 0,
      },
    };
  }

  const record = asRecord(payload);
  const data = asArray<AdminBooking>(record?.data ?? record?.bookings);
  const meta = asRecord(record?.meta);
  return {
    data,
    meta: {
      page: Number(meta?.page ?? 1),
      pageSize: Number(meta?.pageSize ?? data.length),
      total: Number(meta?.total ?? data.length),
      totalPages: Number(meta?.totalPages ?? (data.length > 0 ? 1 : 0)),
    },
  };
}

async function requestBookings(params: ListBookingsParams) {
  return normalizeBookings(await apiRequest<unknown>("/admin/bookings", { params }));
}

async function requestBookingsByKind(
  params: ListBookingsParams,
  kind: "flights" | "hotels"
) {
  try {
    return await requestBookings({ ...params, type: kind });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status < 400) throw error;
    const singular = kind === "flights" ? "flight" : "hotel";
    return requestBookings({ ...params, type: singular as ListBookingsParams["type"] });
  }
}

function mergeBookingPages(
  flights: PaginatedResponse<AdminBooking>,
  hotels: PaginatedResponse<AdminBooking>,
  page: number,
  pageSize: number
): PaginatedResponse<AdminBooking> {
  const data = [...flights.data, ...hotels.data].sort((left, right) => {
    return Date.parse(right.createdAt || "") - Date.parse(left.createdAt || "");
  });
  const total = (flights.meta.total || 0) + (hotels.meta.total || 0);
  return {
    data,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize) || 1),
    },
  };
}

export async function listBookings(params: ListBookingsParams = {}) {
  const { type, ...rest } = params;
  const page = rest.page ?? 1;
  const pageSize = rest.pageSize ?? 20;

  if (type === "flights" || type === "hotels") {
    return requestBookingsByKind(rest, type);
  }

  try {
    return await requestBookings(rest);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status < 500) throw error;

    const [flights, hotels] = await Promise.allSettled([
      requestBookingsByKind(rest, "flights"),
      requestBookingsByKind(rest, "hotels"),
    ]);

    if (flights.status !== "fulfilled" && hotels.status !== "fulfilled") {
      throw error;
    }

    return mergeBookingPages(
      flights.status === "fulfilled"
        ? flights.value
        : { data: [], meta: { page, pageSize, total: 0, totalPages: 0 } },
      hotels.status === "fulfilled"
        ? hotels.value
        : { data: [], meta: { page, pageSize, total: 0, totalPages: 0 } },
      page,
      pageSize
    );
  }
}

export async function getBooking(type: string, id: string) {
  return apiRequest<AdminBookingDetail>(`/admin/bookings/${type}/${id}`);
}

export interface FlightReissueSegmentInput {
  airportOriginCode: string;
  airportDestinationCode: string;
  cabinPreference: string;
  departureDate: string;
  airlineCode: string;
  flightNumber: string;
}

export function previewFlightCancel(id: string) {
  return apiRequest<Record<string, unknown>>(`/admin/bookings/flight/${id}/cancel/preview`, {
    method: "POST",
    body: {},
  });
}

export function confirmFlightCancel(
  id: string,
  body: { quoteId: string; acceptFee?: boolean; expectedFeeAmount?: number }
) {
  return apiRequest<Record<string, unknown>>(`/admin/bookings/flight/${id}/cancel`, {
    method: "POST",
    body,
  });
}

export function previewFlightChange(id: string, segments: FlightReissueSegmentInput[]) {
  return apiRequest<Record<string, unknown>>(`/admin/bookings/flight/${id}/change/preview`, {
    method: "POST",
    body: { segments },
  });
}

export function confirmFlightChange(
  id: string,
  body: {
    quoteId: string;
    segments: FlightReissueSegmentInput[];
    acceptPriceChange?: boolean;
    expectedFeeAmount?: number;
  }
) {
  return apiRequest<Record<string, unknown>>(`/admin/bookings/flight/${id}/change`, {
    method: "POST",
    body,
  });
}

export function refreshFlightServicing(id: string) {
  return apiRequest<Record<string, unknown>>(`/admin/bookings/flight/${id}/servicing`, {
    method: "POST",
    body: {},
  });
}

export function removeTripMember(tripId: string, userId: string) {
  return apiRequest<void>(`/admin/trips/${tripId}/members/${userId}`, { method: "DELETE" });
}

export function deleteTrip(tripId: string) {
  return apiRequest<void>(`/admin/trips/${tripId}`, { method: "DELETE" });
}
