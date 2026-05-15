import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export async function downloadParticipantBibPdf(
  participantId: string,
  bib: number | string | null,
): Promise<boolean> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    toast.error("You must be signed in to download.");
    return false;
  }

  const baseUrl = import.meta.env.VITE_SUPABASE_URL as string;
  const anon = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

  const res = await fetch(`${baseUrl}/functions/v1/get-bib-pdf`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anon,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ participantId }),
  });

  if (!res.ok) {
    let msg = "PDF download failed";
    try {
      const j = (await res.json()) as { error?: string };
      if (j?.error) msg = j.error;
    } catch {
      /* ignore */
    }
    toast.error(msg);
    return false;
  }

  const blob = await res.blob();
  const dispo = res.headers.get("Content-Disposition");
  const m = dispo?.match(/filename="([^"]+)"/);
  const fname = m?.[1] ?? `bib-${bib ?? "participant"}.pdf`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = fname;
  a.click();
  URL.revokeObjectURL(a.href);
  toast.success("PDF downloaded");
  return true;
}

export async function resendParticipantConfirmationEmail(
  registrationId: string,
  participantId: string,
): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke("send-confirmation-email", {
    body: { registrationId, participantId },
  });

  if (error) {
    toast.error(error.message ?? "Failed to send email");
    return false;
  }

  if (data && typeof data === "object" && "error" in data && (data as { error?: string }).error) {
    toast.error(String((data as { error: string }).error));
    return false;
  }

  const result = data as {
    sent?: number;
    failed?: number;
    errors?: { email: string; error: string; sesCode?: string }[];
  };
  if ((result.failed ?? 0) > 0) {
    const first = result.errors?.[0];
    const detail = first?.sesCode ? `${first.sesCode}: ${first.error}` : first?.error;
    toast.error(detail ? `Email failed: ${detail}` : "Failed to send email");
    return false;
  }

  toast.success("Confirmation email sent");
  return true;
}
