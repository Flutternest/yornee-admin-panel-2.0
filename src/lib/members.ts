import { YORI_ASSISTANT_ID, type AdminTripMember } from "@/types/admin";

export function isProtectedMember(member: AdminTripMember): boolean {
  if (member.role === "owner") return true;
  if (member.id === YORI_ASSISTANT_ID) return true;
  const name = member.name.trim().toLowerCase();
  return name === "yori" || name === "yornee ai" || name === "assistant";
}

export function memberName(members: AdminTripMember[], userId?: string | null): string {
  if (!userId) return "—";
  return members.find((member) => member.id === userId)?.name ?? "—";
}
