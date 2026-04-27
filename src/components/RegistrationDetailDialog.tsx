import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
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
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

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
  const [copied, setCopied] = useState(false);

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

  if (!reg) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            Registration Details
            <PaymentStatusBadge status={reg.status} />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-8 py-2">
          {/* Event Info */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              EVENT
            </p>
            <p className="text-lg font-semibold text-foreground">
              {reg.events?.name_en || "—"}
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

              {/* Amount block */}
              <div className="flex items-center justify-between pb-4 border-b border-border/60">
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">
                    {reg.status === "pending_payment" ? "Amount Due" : "Amount Charged"}
                  </p>
                  <p className={cn(
                    "text-2xl font-bold",
                    reg.status === "pending_payment" ? "text-amber-600" : "text-foreground"
                  )}>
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

              {/* Details grid */}
              <div className="pt-4 space-y-3 text-sm">

                {/* Promo code */}
                {reg.promo_code_used && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Promo Code</span>
                    <span className="font-mono font-semibold text-xs bg-muted px-3 py-1 rounded tracking-widest">
                      {reg.promo_code_used}
                    </span>
                  </div>
                )}

                {/* Paid at */}
                {(reg as any).paid_at && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Payment confirmed</span>
                    <span className="font-medium text-foreground">
                      {format(new Date((reg as any).paid_at), "dd MMM yyyy, HH:mm")}
                    </span>
                  </div>
                )}

                {/* Registration created */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Registration date</span>
                  <span className="font-medium text-foreground">
                    {format(new Date(reg.created_at), "dd MMM yyyy, HH:mm")}
                  </span>
                </div>
              </div>

              {/* Stripe IDs — for refunds & accounting */}
              {((reg as any).stripe_payment_intent_id || (reg as any).stripe_session_id) && (
                <div className="mt-4 pt-4 border-t border-border/60 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <CreditCard className="h-3 w-3" />
                    Stripe References
                  </p>

                  {/* Payment Intent — primary link for refunds */}
                  {(reg as any).stripe_payment_intent_id && (
                    <div className="rounded-md bg-muted/50 border border-border/60 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground mb-0.5">Payment Intent (use this to refund)</p>
                          <code className="text-xs font-mono text-foreground break-all">
                            {(reg as any).stripe_payment_intent_id}
                          </code>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => copySessionId((reg as any).stripe_payment_intent_id)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title="Copy Payment Intent ID"
                          >
                            {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                          <a
                            href={`https://dashboard.stripe.com/payments/${(reg as any).stripe_payment_intent_id}`}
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

                  {/* Checkout Session */}
                  {(reg as any).stripe_session_id && (
                    <div className="rounded-md bg-muted/50 border border-border/60 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground mb-0.5">Checkout Session</p>
                          <code className="text-xs font-mono text-foreground break-all">
                            {(reg as any).stripe_session_id}
                          </code>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => copySessionId((reg as any).stripe_session_id)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title="Copy Session ID"
                          >
                            {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                          <a
                            href={`https://dashboard.stripe.com/checkout/sessions/${(reg as any).stripe_session_id}`}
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
              {participants.map((p: any) => (
                <div
                  key={p.id}
                  className="bg-card rounded-xl border border-border p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="font-semibold text-foreground">
                        {p.first_name} {p.last_name}
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {p.race_categories?.name_en ?? "No category"}
                      </p>
                    </div>
                    {p.is_primary && (
                      <Badge className="bg-primary/10 text-primary border-0 text-xs font-medium">
                        PRIMARY
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4 shrink-0" />
                      <span className="truncate">{p.email}</span>
                    </div>

                    {p.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-4 w-4 shrink-0" />
                        <span>{p.phone}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="h-4 w-4 shrink-0" />
                      <span>
                        DOB:{" "}
                        {p.date_of_birth
                          ? format(
                              new Date(p.date_of_birth + "T00:00:00"),
                              "dd MMM yyyy"
                            )
                          : "—"}
                      </span>
                    </div>

                    {(p.town || p.country || p.postal_code) && (
                      <div className="flex items-start gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>
                          {[p.postal_code, p.town, p.country]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>
                    )}

                    {p.address && (
                      <div className="flex items-start gap-2 text-muted-foreground">
                        <Flag className="h-4 w-4 shrink-0 mt-0.5" />
                        <span className="text-xs leading-relaxed">{p.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationDetailDialog;
