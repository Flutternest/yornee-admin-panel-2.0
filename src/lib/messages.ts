import { YORI_ASSISTANT_ID, type AdminTripMember, type AdminTripMessage } from "@/types/admin";
import { memberName } from "@/lib/members";

const AI_MESSAGE_TYPES = new Set([
  "hotels_result",
  "flights_result",
  "places_result",
  "events_result",
  "expense_logged",
  "travel_info",
]);

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function nameFromObject(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const direct =
    text(record.name) ??
    text(record.fullName) ??
    text(record.displayName) ??
    text(record.userName) ??
    text(record.senderName);
  if (direct) return direct;

  const combined = `${text(record.firstName) ?? ""} ${text(record.lastName) ?? ""}`.trim();
  if (combined) return combined;
  return text(record.email);
}

function idFromObject(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  return text(record.id) ?? text(record.userId) ?? text(record.senderId);
}

export function messageSenderId(message: AdminTripMessage): string | null {
  const extra = message as AdminTripMessage & Record<string, unknown>;
  return (
    idFromObject(message.sender) ??
    text(message.senderId) ??
    idFromObject(message.user) ??
    text(message.userId) ??
    text(extra.user_id) ??
    text(extra.sender_id)
  );
}

export function messageSenderLabel(
  message: AdminTripMessage,
  members: AdminTripMember[] = []
): string {
  const extra = message as AdminTripMessage & Record<string, unknown>;
  const named =
    (typeof message.sender === "string" ? text(message.sender) : nameFromObject(message.sender)) ??
    text(message.senderName) ??
    (typeof message.user === "string" ? text(message.user) : nameFromObject(message.user)) ??
    text(message.userName) ??
    text(extra.sender_name) ??
    text(extra.user_name);

  if (named) {
    return named === YORI_ASSISTANT_ID ? "Yori" : named;
  }

  const senderId = messageSenderId(message);
  if (senderId === YORI_ASSISTANT_ID) return "Yori";

  const fromMembers = memberName(members, senderId);
  if (fromMembers !== "—") return fromMembers;

  const type = (message.messageType ?? "").toLowerCase();
  if (AI_MESSAGE_TYPES.has(type) || type.endsWith("_result")) return "Yori";

  return "—";
}
