import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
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
import { MessagePayload } from "@/components/admin/MessagePayload";
import { QueryState } from "@/components/admin/PageHeader";
import { TableCard } from "@/components/admin/TableCard";
import { TablePagination } from "@/components/admin/TablePagination";
import { listTripMessages } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDateTime, toEndIso, toStartIso } from "@/lib/format";
import { messageSenderLabel } from "@/lib/messages";
import type { AiResponseChannel } from "@/types/admin";
import type { TripDetailContext } from "@/pages/admin/TripDetail";

const PAGE_SIZE = 20;

export default function TripMessagesTab() {
  const { trip } = useOutletContext<TripDetailContext>();
  const [page, setPage] = useState(1);
  const [channel, setChannel] = useState<string>("all");
  const [dmOwnerId, setDmOwnerId] = useState<string>("all");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");

  const params = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      channel: channel === "all" ? undefined : (channel as AiResponseChannel),
      dmOwnerId: channel === "ai_dm" && dmOwnerId !== "all" ? dmOwnerId : undefined,
      createdFrom: toStartIso(createdFrom),
      createdTo: toEndIso(createdTo),
    }),
    [page, channel, dmOwnerId, createdFrom, createdTo]
  );

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "trip", trip.id, "messages", params],
    queryFn: () => listTripMessages(trip.id, params),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load messages." : null;

  const dmMembers = trip.members;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Full group chat plus private Yori threads. Private threads are visible because you are an admin.
      </p>

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
        <Select
          value={channel}
          onValueChange={(value) => {
            setChannel(value);
            setPage(1);
            if (value !== "ai_dm") setDmOwnerId("all");
          }}
        >
          <SelectTrigger className="w-full lg:w-40 bg-input-fill">
            <SelectValue placeholder="Channel" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All channels</SelectItem>
            <SelectItem value="group">Group</SelectItem>
            <SelectItem value="ai_dm">Yori DM</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={dmOwnerId}
          onValueChange={(value) => {
            setDmOwnerId(value);
            setPage(1);
          }}
          disabled={channel !== "ai_dm"}
        >
          <SelectTrigger className="w-full lg:w-52 bg-input-fill">
            <SelectValue placeholder="DM owner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All DM owners</SelectItem>
            {dmMembers.map((member) => (
              <SelectItem key={member.id} value={member.id}>
                {member.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={createdFrom}
          onChange={(event) => {
            setCreatedFrom(event.target.value);
            setPage(1);
          }}
          className="w-full lg:w-40 bg-input-fill"
        />
        <Input
          type="date"
          value={createdTo}
          onChange={(event) => {
            setCreatedTo(event.target.value);
            setPage(1);
          }}
          className="w-full lg:w-40 bg-input-fill"
        />
      </div>

      <QueryState
        loading={isLoading}
        error={errorMessage}
        empty={!data?.data.length}
        emptyMessage="No messages match these filters."
      >
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Sender</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Message</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((message) => (
                <TableRow key={message.id} className="align-top">
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {formatDateTime(message.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="outline" className="capitalize border-0 bg-muted">
                        {message.channel === "ai_dm" ? "Yori DM" : "Group"}
                      </Badge>
                      {message.channel === "ai_dm" && (
                        <p className="text-xs text-muted-foreground">
                          {displayValue(message.dmOwnerName)}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {messageSenderLabel(message, trip.members)}
                  </TableCell>
                  <TableCell className="text-xs capitalize">
                    {displayValue(message.messageType)}
                  </TableCell>
                  <TableCell className="max-w-xl space-y-2">
                    {message.replyToId && (
                      <p className="text-xs text-muted-foreground">
                        Reply to {message.replyToId}
                      </p>
                    )}
                    {message.content && (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">
                        {message.content}
                      </p>
                    )}
                    <MessagePayload message={message} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>

        {data?.meta && <TablePagination meta={data.meta} onPageChange={setPage} />}
      </QueryState>
    </div>
  );
}
