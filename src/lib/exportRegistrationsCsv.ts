import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

type RaceCategory = {
  name_en: string;
  name_fr: string;
  start_time: string | null;
  registration_fee: number | null;
};

type Participant = {
  id: string;
  bib_number: number | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  address: string | null;
  postal_code: string | null;
  town: string | null;
  country: string;
  is_primary: boolean;
  confirmation_email_sent_at: string | null;
  created_at: string;
  race_categories: RaceCategory | null;
};

type BuyerInfo = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  heard_about: string;
};

type RegistrationExport = {
  id: string;
  contact_email: string;
  contact_phone: string | null;
  status: string;
  total_amount: number | null;
  discount_amount: number | null;
  promo_code_used: string | null;
  total_participants: number;
  created_at: string;
  stripe_session_id?: string | null;
  stripe_payment_intent_id?: string | null;
  events: { name_en: string; name_fr: string; event_date: string } | null;
  registration_participants: Participant[];
  buyer_info: BuyerInfo[];
};

export const CSV_HEADERS = [
  "Registration ID",
  "Event (EN)",
  "Event (FR)",
  "Event Date",
  "Registration Status",
  "Contact Email",
  "Contact Phone",
  "Total Amount (CHF)",
  "Discount (CHF)",
  "Promo Code",
  "Total Participants",
  "Registered At",
  "Stripe Session ID",
  "Stripe Payment Intent ID",
  "BIB Number",
  "Participant First Name",
  "Participant Last Name",
  "Participant Email",
  "Participant Phone",
  "Date of Birth",
  "Address",
  "Postal Code",
  "Town",
  "Country",
  "Is Primary",
  "Race Category (EN)",
  "Race Category (FR)",
  "Category Start Time",
  "Category Fee (CHF)",
  "Confirmation Email Sent",
  "Buyer First Name",
  "Buyer Last Name",
  "Buyer Email",
  "Buyer Phone",
  "Heard About",
] as const;

const escapeCsvCell = (value: unknown): string => {
  if (value == null || value === "") return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
};

const formatDate = (value: string | null | undefined) => {
  if (!value) return "";
  try {
    return format(new Date(value.includes("T") ? value : `${value}T00:00:00`), "yyyy-MM-dd");
  } catch {
    return value;
  }
};

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "";
  try {
    return format(new Date(value), "yyyy-MM-dd HH:mm");
  } catch {
    return value;
  }
};

const formatTime = (value: string | null | undefined) => {
  if (!value) return "";
  try {
    const d = new Date(value.includes("T") ? value : `1970-01-01T${value}`);
    return format(d, "HH:mm");
  } catch {
    return value;
  }
};

const buildRow = (
  reg: RegistrationExport,
  participant: Participant | null,
  buyer: BuyerInfo | null,
): string[] => {
  const cat = participant?.race_categories ?? null;
  return [
    reg.id,
    reg.events?.name_en ?? "",
    reg.events?.name_fr ?? "",
    formatDate(reg.events?.event_date),
    reg.status ?? "",
    reg.contact_email,
    reg.contact_phone ?? "",
    reg.total_amount != null ? Number(reg.total_amount).toFixed(2) : "",
    reg.discount_amount != null ? Number(reg.discount_amount).toFixed(2) : "",
    reg.promo_code_used ?? "",
    String(reg.total_participants),
    formatDateTime(reg.created_at),
    reg.stripe_session_id ?? "",
    reg.stripe_payment_intent_id ?? "",
    participant?.bib_number != null ? String(participant.bib_number) : "",
    participant?.first_name ?? "",
    participant?.last_name ?? "",
    participant?.email ?? "",
    participant?.phone ?? "",
    formatDate(participant?.date_of_birth),
    participant?.address ?? "",
    participant?.postal_code ?? "",
    participant?.town ?? "",
    participant?.country ?? "",
    participant ? (participant.is_primary ? "Yes" : "No") : "",
    cat?.name_en ?? "",
    cat?.name_fr ?? "",
    formatTime(cat?.start_time),
    cat?.registration_fee != null ? Number(cat.registration_fee).toFixed(2) : "",
    participant?.confirmation_email_sent_at
      ? formatDateTime(participant.confirmation_email_sent_at)
      : "",
    buyer?.first_name ?? "",
    buyer?.last_name ?? "",
    buyer?.email ?? "",
    buyer?.phone ?? "",
    buyer?.heard_about ?? "",
  ];
};

export const registrationsToCsv = (registrations: RegistrationExport[]): string => {
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const reg of registrations) {
    const buyer = reg.buyer_info?.[0] ?? null;
    const participants = reg.registration_participants ?? [];

    if (participants.length === 0) {
      lines.push(buildRow(reg, null, buyer).map(escapeCsvCell).join(","));
      continue;
    }

    for (const participant of participants) {
      lines.push(buildRow(reg, participant, buyer).map(escapeCsvCell).join(","));
    }
  }

  return "\uFEFF" + lines.join("\r\n");
};

export const fetchRegistrationsForExport = async (eventId: string) => {
  const { data, error } = await supabase
    .from("registrations")
    .select(
      `
      id,
      contact_email,
      contact_phone,
      status,
      total_amount,
      discount_amount,
      promo_code_used,
      total_participants,
      created_at,
      stripe_session_id,
      stripe_payment_intent_id,
      events ( name_en, name_fr, event_date ),
      registration_participants (
        id,
        bib_number,
        first_name,
        last_name,
        email,
        phone,
        date_of_birth,
        address,
        postal_code,
        town,
        country,
        is_primary,
        confirmation_email_sent_at,
        created_at,
        race_categories ( name_en, name_fr, start_time, registration_fee )
      ),
      buyer_info ( first_name, last_name, email, phone, heard_about )
    `,
    )
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as RegistrationExport[];
};

export const downloadRegistrationsCsv = (filename: string, csv: string) => {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "event";
