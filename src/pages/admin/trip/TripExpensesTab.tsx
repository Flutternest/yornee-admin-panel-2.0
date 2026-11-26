import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { getTripExpenses } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatMoney, titleCase } from "@/lib/format";
import { memberName } from "@/lib/members";
import type { TripDetailContext } from "@/pages/admin/TripDetail";

export default function TripExpensesTab() {
  const { trip } = useOutletContext<TripDetailContext>();
  const currencies = Array.from(
    new Set([trip.primaryCurrency, trip.originCurrency, trip.destinationCurrency].filter(Boolean))
  ) as string[];
  const [viewCurrency, setViewCurrency] = useState(trip.primaryCurrency);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "trip", trip.id, "expenses", viewCurrency],
    queryFn: () => getTripExpenses(trip.id, { viewCurrency }),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load expenses." : null;

  const expenses = data?.expenses ?? [];
  const currency = data?.viewCurrency || viewCurrency;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Shared expenses for this group. Amounts default to the trip currency. Viewer-relative
          balances are not tied to the admin account.
        </p>
        {currencies.length > 1 && (
          <div className="flex flex-wrap gap-2 shrink-0">
            {currencies.map((code) => (
              <Button
                key={code}
                size="sm"
                variant={viewCurrency === code ? "default" : "outline"}
                onClick={() => setViewCurrency(code)}
              >
                {code}
              </Button>
            ))}
          </div>
        )}
      </div>

      <QueryState
        loading={isLoading}
        error={errorMessage}
        empty={!expenses.length}
        emptyMessage="No shared expenses for this group."
      >
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Expense</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Paid by</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Splits</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    <p className="font-medium">{expense.title}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {displayValue(expense.source)}
                    </p>
                  </TableCell>
                  <TableCell className="capitalize">{displayValue(expense.category)}</TableCell>
                  <TableCell>
                    {displayValue(expense.paidByName) !== "—"
                      ? expense.paidByName
                      : memberName(trip.members, expense.paidByUserId)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatDate(expense.expenseDate)}
                  </TableCell>
                  <TableCell>
                    <p>{formatMoney(expense.amountInViewCurrency ?? expense.amountOriginal, currency)}</p>
                    {expense.currencyOriginal &&
                      expense.currencyOriginal !== currency &&
                      expense.amountOriginal != null && (
                        <p className="text-xs text-muted-foreground">
                          {formatMoney(expense.amountOriginal, expense.currencyOriginal)}
                        </p>
                      )}
                  </TableCell>
                  <TableCell className="text-xs space-y-1">
                    {(expense.splits ?? []).length === 0 && "—"}
                    {(expense.splits ?? []).map((split) => (
                      <p key={split.id ?? split.userId}>
                        {split.userName || memberName(trip.members, split.userId)}:{" "}
                        {formatMoney(split.amountInViewCurrency ?? split.amountOriginal, currency)}
                        {split.isSettled ? " (settled)" : ""}
                      </p>
                    ))}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="border-0 bg-muted capitalize">
                      {titleCase(expense.status)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      </QueryState>
    </div>
  );
}
