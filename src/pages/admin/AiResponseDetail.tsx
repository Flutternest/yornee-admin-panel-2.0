import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, QueryState } from "@/components/admin/PageHeader";
import { getAiResponse } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDateTime } from "@/lib/format";

export default function AiResponseDetail() {
  const { id: tripId = "", responseId = "" } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "trip", tripId, "ai-response", responseId],
    queryFn: () => getAiResponse(tripId, responseId),
    enabled: !!tripId && !!responseId,
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load AI response." : null;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="gap-2 -ml-2" asChild>
        <Link to={`/admin/trips/${tripId}`}>
          <ArrowLeft className="h-4 w-4" />
          Back to group
        </Link>
      </Button>

      <QueryState loading={isLoading} error={errorMessage}>
        {data && (
          <>
            <PageHeader
              title="AI response"
              description={displayValue(data.tripName) ?? "Trip message detail"}
            />

            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="capitalize border-0 bg-muted">
                {data.channel === "ai_dm" ? "AI DM" : "Group"}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {formatDateTime(data.createdAt)}
              </span>
            </div>

            <Card className="border border-border shadow-panel dark:shadow-none">
              <CardHeader>
                <CardTitle className="text-base">Response</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {displayValue(data.content) || "(No text content)"}
                </p>
              </CardContent>
            </Card>

            {data.inReplyTo && (
              <Card className="border border-border shadow-panel dark:shadow-none">
                <CardHeader>
                  <CardTitle className="text-base">In reply to</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p>
                    <span className="text-muted-foreground">User: </span>
                    {displayValue(data.inReplyTo.userName)}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Type: </span>
                    {data.inReplyTo.messageType}
                  </p>
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {displayValue(data.inReplyTo.content)}
                  </p>
                </CardContent>
              </Card>
            )}

            {data.metadata && Object.keys(data.metadata).length > 0 && (
              <Card className="border border-border shadow-panel dark:shadow-none">
                <CardHeader>
                  <CardTitle className="text-base">Metadata</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="text-xs overflow-auto rounded-md bg-muted p-4">
                    {JSON.stringify(data.metadata, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </QueryState>
    </div>
  );
}
