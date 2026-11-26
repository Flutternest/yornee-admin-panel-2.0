import { Link, NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PageHeader, QueryState } from "@/components/admin/PageHeader";
import { TripStatusBadge } from "@/components/admin/TripStatusBadge";
import { tripDetailTabs, tripTabPath } from "@/config/trip-tabs";
import { deleteTrip, getTrip } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { displayValue } from "@/lib/format";
import type { AdminTripDetail } from "@/types/admin";

export interface TripDetailContext {
  trip: AdminTripDetail;
}

export default function TripDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  const tripQuery = useQuery({
    queryKey: ["admin", "trip", id],
    queryFn: () => getTrip(id),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTrip(id),
    onSuccess: () => {
      toast.success("Group deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard-stats"] });
      navigate("/admin/trips");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Failed to delete group.");
    },
  });

  const tripError =
    tripQuery.error instanceof ApiError
      ? tripQuery.error.message
      : tripQuery.error
        ? "Failed to load group."
        : null;

  const trip = tripQuery.data;
  const canDelete = trip ? confirmName.trim() === trip.name : false;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="gap-2 -ml-2" asChild>
        <Link to="/admin/trips">
          <ArrowLeft className="h-4 w-4" />
          Back to groups
        </Link>
      </Button>

      <QueryState loading={tripQuery.isLoading} error={tripError}>
        {trip && (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <PageHeader title={trip.name} description={displayValue(trip.destinationName)} />
                <div className="flex flex-wrap items-center gap-2">
                  <TripStatusBadge status={trip.status} />
                  <span className="text-sm text-muted-foreground">
                    {trip.memberCount} members
                  </span>
                </div>
              </div>
              <Button
                variant="destructive"
                size="sm"
                className="shrink-0"
                onClick={() => {
                  setConfirmName("");
                  setDeleteOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete group
              </Button>
            </div>

            <nav className="flex flex-wrap gap-1 border-b border-border">
              {tripDetailTabs.map((tab) => (
                <NavLink
                  key={tab.label}
                  to={tripTabPath(trip.id, tab.to)}
                  end={"end" in tab ? tab.end : false}
                  className={({ isActive }) =>
                    cn(
                      "px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
                      isActive
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </nav>

            <Outlet context={{ trip } satisfies TripDetailContext} />

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this group permanently?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes the group, chat, members, itinerary, expenses, and bookings.
                    It is not the same as marking the group cancelled. Type{" "}
                    <span className="font-medium text-foreground">{trip.name}</span> to confirm.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Input
                  value={confirmName}
                  onChange={(event) => setConfirmName(event.target.value)}
                  placeholder={trip.name}
                />
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <Button
                    variant="destructive"
                    disabled={!canDelete || deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate()}
                  >
                    {deleteMutation.isPending ? "Deleting…" : "Delete group"}
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </QueryState>
    </div>
  );
}
