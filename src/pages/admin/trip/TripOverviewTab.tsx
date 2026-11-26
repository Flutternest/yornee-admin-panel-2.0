import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableCard } from "@/components/admin/TableCard";
import { TripStatusBadge } from "@/components/admin/TripStatusBadge";
import { removeTripMember } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatDateTime, formatMoney, titleCase } from "@/lib/format";
import { isProtectedMember } from "@/lib/members";
import type { AdminTripMember } from "@/types/admin";
import type { TripDetailContext } from "@/pages/admin/TripDetail";

function invitationLabel(status?: string | null) {
  if (status === "joined_via_invite") return "Via invite";
  if (status === "joined_directly") return "Direct";
  return "—";
}

export default function TripOverviewTab() {
  const { trip } = useOutletContext<TripDetailContext>();
  const queryClient = useQueryClient();
  const [memberToRemove, setMemberToRemove] = useState<AdminTripMember | null>(null);

  const removeMutation = useMutation({
    mutationFn: (userId: string) => removeTripMember(trip.id, userId),
    onSuccess: () => {
      toast.success("Member removed.");
      setMemberToRemove(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "trip", trip.id] });
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Failed to remove member.");
    },
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <InfoCard label="Status" value={<TripStatusBadge status={trip.status} />} />
        <InfoCard label="Members" value={String(trip.memberCount)} />
        <InfoCard
          label="Dates"
          value={`${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`}
        />
        <InfoCard label="Currency" value={trip.primaryCurrency} />
        <InfoCard label="Creation mode" value={titleCase(trip.creationMode)} />
        <InfoCard label="Category" value={displayValue(trip.category)} />
        <InfoCard
          label="Budget"
          value={
            trip.budgetMin != null || trip.budgetMax != null
              ? `${formatMoney(trip.budgetMin, trip.primaryCurrency)} – ${formatMoney(trip.budgetMax, trip.primaryCurrency)}`
              : "—"
          }
        />
        <InfoCard label="Travellers" value={displayValue(trip.travellerCount)} />
      </div>

      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Members</h2>
          <p className="text-sm text-muted-foreground">
            A member appears here only after they have joined. Pending invites are not stored.
          </p>
        </div>

        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Invited by</TableHead>
                <TableHead>How they joined</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {trip.members.map((member) => {
                const protectedMember = isProtectedMember(member);
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.name}</TableCell>
                    <TableCell>{displayValue(member.email)}</TableCell>
                    <TableCell className="capitalize">{member.role}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {formatDateTime(member.joinedAt)}
                    </TableCell>
                    <TableCell>{displayValue(member.invitedByName)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-0 bg-muted">
                        {invitationLabel(member.invitationStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={protectedMember}
                        title={
                          protectedMember
                            ? "The group owner and Yori assistant cannot be removed."
                            : "Remove member"
                        }
                        onClick={() => setMemberToRemove(member)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableCard>
      </div>

      <AlertDialog open={!!memberToRemove} onOpenChange={(open) => !open && setMemberToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {memberToRemove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will leave this group. Expenses and messages stay attributed to them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={removeMutation.isPending || !memberToRemove}
              onClick={() => memberToRemove && removeMutation.mutate(memberToRemove.id)}
            >
              {removeMutation.isPending ? "Removing…" : "Remove member"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card className="border border-border shadow-panel dark:shadow-none">
      <CardContent className="pt-4">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <div className="text-sm font-medium text-foreground capitalize">{value}</div>
      </CardContent>
    </Card>
  );
}
