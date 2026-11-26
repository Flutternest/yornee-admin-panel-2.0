import { formatMoney } from "@/lib/format";
import type { AdminTripMessage } from "@/types/admin";
import { JsonDialog } from "@/components/admin/JsonDialog";

function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
}

function resultItems(json: Record<string, unknown> | null | undefined) {
  if (!json) return [];
  return records(json.results ?? json.hotels ?? json.flights ?? json.places ?? json.events).slice(0, 8);
}

function itemTitle(item: Record<string, unknown>) {
  return String(
    item.name ??
      item.hotelName ??
      item.title ??
      item.airlineName ??
      item.airline ??
      item.route ??
      "Result"
  );
}

function itemSubtitle(item: Record<string, unknown>) {
  return (
    (typeof item.city === "string" && item.city) ||
    (typeof item.route === "string" && item.route) ||
    (typeof item.address === "string" && item.address) ||
    (typeof item.venue === "string" && item.venue) ||
    null
  );
}

function itemPrice(item: Record<string, unknown>) {
  return formatMoney(item.price ?? item.total ?? item.amount, typeof item.currency === "string" ? item.currency : null);
}

export function MessagePayload({ message }: { message: AdminTripMessage }) {
  const json = message.contentJson ?? null;
  const items = resultItems(json);

  if (!json && !message.summary) return null;

  return (
    <div className="space-y-2">
      {message.summary && (
        <p className="text-xs text-muted-foreground">{message.summary}</p>
      )}
      {items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {items.map((item, index) => {
            const price = itemPrice(item);
            const subtitle = itemSubtitle(item);
            return (
              <div
                key={String(item.id ?? item.itemId ?? index)}
                className="rounded-md border border-border bg-muted/40 px-3 py-2"
              >
                <p className="text-sm font-medium truncate">{itemTitle(item)}</p>
                {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
                {price !== "—" && <p className="text-xs mt-1">{price}</p>}
              </div>
            );
          })}
        </div>
      )}
      {json && <JsonDialog title="Card payload" data={json} triggerLabel="View card JSON" />}
    </div>
  );
}
