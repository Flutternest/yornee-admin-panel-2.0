import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ShoppingBag,
  Megaphone,
  Tag,
  Mail,
  Phone,
  MapPin,
  Flag,
  CalendarDays,
  User,
  CreditCard,
  ExternalLink,
  Copy,
  Check,
  Download,
  Send,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  downloadParticipantBibPdf,
  resendParticipantConfirmationEmail,
} from "@/lib/participantActions";

interface RegistrationDetailDialogProps {
  registrationId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const paymentStatusConfig: Record<string, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-green-50 text-green-700" },
  free: { label: "Free", className: "bg-blue-50 text-blue-700" },
  confirmed: { label: "Confirmed", className: "bg-green-50 text-green-700" },
  pending_payment: { label: "Pending Payment", className: "bg-amber-50 text-amber-700" },
};

const PaymentStatusBadge = ({ status }: { status: string }) => {
  const config = paymentStatusConfig[status] ?? { label: status, className: "bg-muted text-muted-foreground" };
  return (
    <Badge variant="outline" className={cn("text-xs font-medium border-0", config.className)}>
      {config.label}
    </Badge>
  );
};

const RegistrationDetailDialog = ({
  registrationId,
  open,
  onOpenChange,
}: RegistrationDetailDialogProps) => {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [pdfLoadingId, setPdfLoadingId] = useState<string | null>(null);
  const [emailLoadingId, setEmailLoadingId] = useState<string | null>(null);

  const copySessionId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const { data: registration, isLoading } = useQuery({
    queryKey: ["registration_detail", registrationId],
    queryFn: async () => {
      if (!registrationId) return null;

      const { data, error } = await supabase
        .from("registrations")
        .select(`
          *,
          events(name_en, name_fr),
          registration_participants(
            *,
            race_categories(name_en, name_fr)
          ),
          buyer_info(*)
        `)
        .eq("id", registrationId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!registrationId && open,
  });

  const reg = registration;
  const participants = reg?.registration_participants ?? [];
  const buyer = reg?.buyer_info?.[0] ?? null;

  const downloadBibPdf = async (participantId: string, bib: number | string | null) => {
    setPdfLoadingId(participantId);
    try {
      await downloadParticipantBibPdf(participantId, bib);
    } catch (e) {
      console.error(e);
    } finally {
      setPdfLoadingId(null);
    }
  };

  const resendParticipantEmail = async (participantId: string) => {
    if (!registrationId) return;
    setEmailLoadingId(participantId);
    try {
      const ok = await resendParticipantConfirmationEmail(registrationId, participantId);
      if (ok) {
        await queryClient.invalidateQueries({ queryKey: ["registration_detail", registrationId] });
        await queryClient.invalidateQueries({ queryKey: ["participants_flat"] });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEmailLoadingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            Registration Details
            {reg?.status && <PaymentStatusBadge status={reg.status} />}
          </DialogTitle>
        </DialogHeader>

        {!registrationId ? null : isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground text-sm gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading…
          </div>
        ) : !reg ? (
          <p className="text-sm text-muted-foreground py-8 text-center">Registration not found.</p>
        ) : (
          <div className="space-y-8 py-2">
            {/* Event Info */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                EVENT
              </p>
              <p className="text-lg font-semibold text-foreground">
                {reg.events?.name_fr || reg.events?.name_en || "—"}
              </p>
              <p className="text-sm text-muted-foreground">
                {reg.contact_email}
                {reg.contact_phone && ` • ${reg.contact_phone}`}
              </p>
            </div>

            {/* Buyer Information */}
            {buyer && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                  <ShoppingBag className="h-3 w-3" />
                  BUYER INFORMATION
                </p>
                <div className="bg-card rounded-lg border border-border/60 p-5 shadow-sm">
                  <p className="text-sm font-semibold text-foreground mb-3">
                    {buyer.first_name} {buyer.last_name}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4 shrink-0" />
                      <span>{buyer.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4 shrink-0" />
                      <span>{buyer.phone}</span>
                    </div>
                    <div className="col-span-2 flex items-start gap-2 text-muted-foreground">
                      <Megaphone className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        Heard about us:{" "}
                        <span className="text-foreground font-medium">
                          {buyer.heard_about.replace(/_/g, " ")}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Summary */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Tag className="h-3 w-3" />
                PAYMENT SUMMARY
              </p>
              <div className="bg-card rounded-lg border border-border/60 p-5 shadow-sm space-y-0 max-w-lg">
                <div className="flex items-center justify-between pb-4 border-b border-border/60">
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      {reg.status === "pending_payment" ? "Amount Due" : "Amount Charged"}
                    </p>
                    <p
                      className={cn(
                        "text-2xl font-bold",
                        reg.status === "pending_payment" ? "text-amber-600" : "text-foreground",
                      )}
                    >
                      {reg.total_amount == null
                        ? "—"
                        : Number(reg.total_amount) === 0
                          ? "Free"
                          : `CHF ${Number(reg.total_amount).toFixed(2)}`}
                    </p>
                    {reg.discount_amount != null && Number(reg.discount_amount) > 0 && (
                      <p className="text-xs text-green-700 mt-0.5">
                        −CHF {Number(reg.discount_amount).toFixed(2)} discount applied
                        {reg.promo_code_used && ` (${reg.promo_code_used})`}
                      </p>
                    )}
                  </div>
                  <PaymentStatusBadge status={reg.status} />
                </div>

                <div className="pt-4 space-y-3 text-sm">
                  {reg.promo_code_used && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Promo Code</span>
                      <span className="font-mono font-semibold text-xs bg-muted px-3 py-1 rounded tracking-widest">
                        {reg.promo_code_used}
                      </span>
                    </div>
                  )}

                  {(reg as Record<string, unknown>).paid_at && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Payment confirmed</span>
                      <span className="font-medium text-foreground">
                        {format(new Date(String((reg as Record<string, unknown>).paid_at)), "dd MMM yyyy, HH:mm")}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Registration date</span>
                    <span className="font-medium text-foreground">
                      {format(new Date(reg.created_at), "dd MMM yyyy, HH:mm")}
                    </span>
                  </div>
                </div>

                {((reg as Record<string, unknown>).stripe_payment_intent_id ||
                  (reg as Record<string, unknown>).stripe_session_id) && (
                  <div className="mt-4 pt-4 border-t border-border/60 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <CreditCard className="h-3 w-3" />
                      Stripe References
                    </p>

                    {(reg as Record<string, unknown>).stripe_payment_intent_id && (
                      <div className="rounded-md bg-muted/50 border border-border/60 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-muted-foreground mb-0.5">Payment Intent (use this to refund)</p>
                            <code className="text-xs font-mono text-foreground break-all">
                              {String((reg as Record<string, unknown>).stripe_payment_intent_id)}
                            </code>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                copySessionId(String((reg as Record<string, unknown>).stripe_payment_intent_id))
                              }
                              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Copy Payment Intent ID"
                            >
                              {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                            <a
                              href={`https://dashboard.stripe.com/payments/${(reg as Record<string, unknown>).stripe_payment_intent_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Open in Stripe Dashboard (refund from here)"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    )}

                    {(reg as Record<string, unknown>).stripe_session_id && (
                      <div className="rounded-md bg-muted/50 border border-border/60 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-muted-foreground mb-0.5">Checkout Session</p>
                            <code className="text-xs font-mono text-foreground break-all">
                              {String((reg as Record<string, unknown>).stripe_session_id)}
                            </code>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => copySessionId(String((reg as Record<string, unknown>).stripe_session_id))}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Copy Session ID"
                            >
                              {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                            <a
                              href={`https://dashboard.stripe.com/checkout/sessions/${(reg as Record<string, unknown>).stripe_session_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="View Checkout Session in Stripe"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Participants */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-2">
                <User className="h-4 w-4" />
                PARTICIPANTS ({participants.length})
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {participants.map((p: Record<string, unknown>) => (
                  <div key={String(p.id)} className="bg-card rounded-xl border border-border p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {String(p.first_name)} {String(p.last_name)}
                        </p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {(p.race_categories as { name_fr?: string; name_en?: string } | null)?.name_fr ??
                            (p.race_categories as { name_en?: string } | null)?.name_en ??
                            "No category"}
                        </p>
                        <p className="text-xs font-bold text-foreground mt-2 tabular-nums tracking-wide">
                          BIB {p.bib_number != null ? `#${p.bib_number}` : "—"}
                        </p>
                        {p.confirmation_email_sent_at ? (
                          <p className="text-xs text-green-700 mt-1">
                            Email sent{" "}
                            {format(new Date(String(p.confirmation_email_sent_at)), "dd MMM yyyy HH:mm")}
                          </p>
                        ) : (
                          <p className="text-xs text-amber-700 mt-1 font-medium">Email not sent</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        {p.is_primary && (
                          <Badge className="bg-primary/10 text-primary border-0 text-xs font-medium">PRIMARY</Badge>
                        )}
                        <div className="flex flex-wrap gap-1.5 justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            disabled={pdfLoadingId === p.id}
                            onClick={() => downloadBibPdf(String(p.id), p.bib_number as number | null)}
                          >
                            {pdfLoadingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5 mr-1" />
                            )}
                            PDF
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="h-8 text-xs"
                            disabled={emailLoadingId === p.id}
                            onClick={() => resendParticipantEmail(String(p.id))}
                          >
                            {emailLoadingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5 mr-1" />
                            )}
                            Email
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4 shrink-0" />
                        <span className="truncate">{String(p.email)}</span>
                      </div>

                      {p.phone && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-4 w-4 shrink-0" />
                          <span>{String(p.phone)}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-muted-foreground">
                        <CalendarDays className="h-4 w-4 shrink-0" />
                        <span>
                          DOB:{" "}
                          {p.date_of_birth
                            ? format(new Date(String(p.date_of_birth) + "T00:00:00"), "dd MMM yyyy")
                            : "—"}
                        </span>
                      </div>

                      {(p.town || p.country || p.postal_code) && (
                        <div className="flex items-start gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>
                            {[p.postal_code, p.town, p.country].filter(Boolean).join(", ")}
                          </span>
                        </div>
                      )}

                      {p.address && (
                        <div className="flex items-start gap-2 text-muted-foreground">
                          <Flag className="h-4 w-4 shrink-0 mt-0.5" />
                          <span className="text-xs leading-relaxed">{String(p.address)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationDetailDialog;
