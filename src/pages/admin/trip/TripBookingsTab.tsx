import { BookingsView } from "@/pages/admin/Bookings";
import { useOutletContext } from "react-router-dom";
import type { TripDetailContext } from "@/pages/admin/TripDetail";

export default function TripBookingsTab() {
  const { trip } = useOutletContext<TripDetailContext>();
  return <BookingsView tripId={trip.id} />;
}
