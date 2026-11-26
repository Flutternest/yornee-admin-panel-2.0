import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { listUsers } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDateTime } from "@/lib/format";

const PAGE_SIZE = 20;

export default function Users() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "users", page, search],
    queryFn: () => listUsers({ page, pageSize: PAGE_SIZE, search: search || undefined }),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load users." : null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="All registered app users" />

      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, or phone…"
            className="pl-9 bg-input-fill"
          />
        </div>
      </form>

      <QueryState
        loading={isLoading}
        error={errorMessage}
        empty={!data?.data.length}
        emptyMessage="No users match your search."
      >
        <CardTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{displayValue(user.email)}</TableCell>
                  <TableCell>{displayValue(user.phone)}</TableCell>
                  <TableCell className="capitalize">{user.primaryMethod}</TableCell>
                  <TableCell>
                    {user.isAdmin ? (
                      <Badge>Admin</Badge>
                    ) : (
                      <Badge variant="secondary">User</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(user.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardTable>

        {data?.meta && (
          <TablePagination meta={data.meta} onPageChange={setPage} />
        )}
      </QueryState>
    </div>
  );
}

function CardTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card shadow-panel dark:shadow-none overflow-hidden">
      {children}
    </div>
  );
}
