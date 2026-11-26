export const tripDetailTabs = [
  { to: "", label: "Overview", end: true },
  { to: "messages", label: "Messages" },
  { to: "itinerary", label: "Itinerary" },
  { to: "expenses", label: "Expenses" },
  { to: "travel", label: "Travel" },
  { to: "bookings", label: "Bookings" },
] as const;

export function tripTabPath(tripId: string, segment = "") {
  return segment ? `/admin/trips/${tripId}/${segment}` : `/admin/trips/${tripId}`;
}
