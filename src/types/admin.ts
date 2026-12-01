export interface PaginatedMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface DashboardStats {
  totalUsers: number;
  totalTrips: number;
  totalAdmins: number;
}

export interface AdminUser {
  id: string;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  primaryMethod: "email" | "phone" | "google" | "apple";
  isAdmin: boolean;
  country?: string | null;
  gender?: "male" | "female" | "other" | "prefer_not_to_say" | null;
  defaultCurrency?: string | null;
  avatarKey?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TripStatus = "planning" | "active" | "completed" | "cancelled";
export type TripCreationMode = "manual" | "ai_initiated" | "from_destination";

export interface AdminTripListItem {
  id: string;
  name: string;
  category?: string | null;
  status: TripStatus;
  destinationName?: string | null;
  destinationId?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  primaryCurrency: string;
  originCurrency: string;
  destinationCurrency?: string | null;
  travellerCount?: number | null;
  memberCount: number;
  creationMode: TripCreationMode;
  createdBy: string;
  createdByName?: string | null;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserPreference {
  id: string;
  category: string;
  value: string;
  rawMessage: string;
  confidence: number;
  createdAt: string;
  updatedAt: string;
}

export type InvitationStatus = "joined_via_invite" | "joined_directly";

export interface AdminTripMember {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  primaryMethod: string;
  isAdmin: boolean;
  role: "owner" | "member";
  joinedAt: string;
  invitedBy?: string | null;
  invitedByName?: string | null;
  invitationStatus?: InvitationStatus | null;
  preferences: AdminUserPreference[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminTripDetail {
  id: string;
  name: string;
  category?: string | null;
  status: TripStatus;
  createdBy: string;
  creationMode: TripCreationMode;
  destinationName?: string | null;
  destinationId?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  primaryCurrency: string;
  originCurrency: string;
  destinationCurrency?: string | null;
  travellerCount?: number | null;
  memberCount: number;
  members: AdminTripMember[];
  createdAt: string;
  updatedAt: string;
}

export type AiResponseChannel = "group" | "ai_dm";

export interface AdminAiResponsePrompt {
  id: string;
  userId: string;
  userName?: string | null;
  messageType: string;
  content?: string | null;
}

export interface AdminAiResponseListItem {
  id: string;
  tripId: string;
  tripName?: string | null;
  channel: AiResponseChannel;
  content?: string | null;
  dmOwnerId?: string | null;
  dmOwnerName?: string | null;
  replyToId?: string | null;
  inReplyTo?: AdminAiResponsePrompt | null;
  createdAt: string;
}

export interface AdminAiResponseDetail extends AdminAiResponseListItem {
  metadata?: Record<string, unknown> | null;
}

export interface ListUsersParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isAdmin?: boolean;
  sortBy?: "createdAt" | "updatedAt" | "name" | "email";
  sortOrder?: "asc" | "desc";
}

export interface ListTripsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: TripStatus;
  sortBy?: "createdAt" | "updatedAt" | "name" | "startDate" | "status";
  sortOrder?: "asc" | "desc";
}

export interface ListAiResponsesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  channel?: AiResponseChannel;
  sortOrder?: "asc" | "desc";
}

export interface AdminMessageSender {
  id?: string | null;
  userId?: string | null;
  name?: string | null;
  fullName?: string | null;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

export interface AdminTripMessage {
  id: string;
  tripId?: string;
  channel: AiResponseChannel;
  dmOwnerId?: string | null;
  dmOwnerName?: string | null;
  sender?: AdminMessageSender | string | null;
  senderId?: string | null;
  senderName?: string | null;
  user?: AdminMessageSender | string | null;
  userId?: string | null;
  userName?: string | null;
  messageType?: string | null;
  content?: string | null;
  summary?: string | null;
  replyToId?: string | null;
  contentJson?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ListTripMessagesParams {
  page?: number;
  pageSize?: number;
  sortOrder?: "asc" | "desc";
  channel?: AiResponseChannel;
  dmOwnerId?: string;
  createdFrom?: string;
  createdTo?: string;
}

export type ItineraryKind = "activity" | "hotel" | "flight" | "event";
export type ItineraryStatus = "suggested" | "accepted" | "dismissed";
export type ItinerarySource = "firstSet" | "ask" | "manual" | "booking";

export interface AdminItineraryItem {
  id: string;
  tripId?: string;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  kind: ItineraryKind | string;
  status: ItineraryStatus | string;
  title: string;
  subtitle?: string | null;
  payload?: Record<string, unknown> | null;
  source?: ItinerarySource | string | null;
  externalId?: string | null;
}

export interface AdminItineraryDay {
  date: string;
  items: AdminItineraryItem[];
}

export interface AdminTripItinerary {
  days: AdminItineraryDay[];
}

export interface AdminExpenseSplit {
  id?: string;
  userId: string;
  userName?: string | null;
  amountOriginal?: string | number | null;
  amountInViewCurrency?: string | number | null;
  currencyOriginal?: string | null;
  settledAmount?: string | number | null;
  remainingAmount?: string | number | null;
  isSettled?: boolean;
  settledAt?: string | null;
}

export interface AdminExpense {
  id: string;
  tripId?: string;
  category?: string | null;
  title: string;
  paidByUserId?: string | null;
  paidByName?: string | null;
  source?: string | null;
  status?: string | null;
  expenseDate?: string | null;
  amountInViewCurrency?: string | number | null;
  viewCurrency?: string | null;
  currencyOriginal?: string | null;
  amountOriginal?: string | number | null;
  splits?: AdminExpenseSplit[];
  createdAt?: string;
}

export interface AdminTripExpenses {
  expenses: AdminExpense[];
  viewCurrency?: string | null;
}

export interface AdminFlightSearch {
  id?: string;
  origin?: string | null;
  destination?: string | null;
  departureDate?: string | null;
  returnDate?: string | null;
  dates?: string | null;
  channel?: AiResponseChannel | string | null;
  requestedById?: string | null;
  requestedByName?: string | null;
  userId?: string | null;
  userName?: string | null;
  createdAt?: string | null;
}

export interface AdminHotelSearch {
  id?: string;
  location?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  channel?: AiResponseChannel | string | null;
  requestedById?: string | null;
  requestedByName?: string | null;
  userId?: string | null;
  userName?: string | null;
  createdAt?: string | null;
}

export interface AdminTripTravel {
  flightSearches: AdminFlightSearch[];
  hotelSearches: AdminHotelSearch[];
}

export type BookingType = "flight" | "hotel";
export type BookingTypeFilter = "all" | "flights" | "hotels";
export type BookingStatus =
  | "started"
  | "fare_shown"
  | "fare_validated"
  | "awaiting_passengers"
  | "awaiting_payment"
  | "rooms_shown"
  | "rate_selected"
  | "confirming"
  | "confirmed"
  | "failed"
  | "cancelled";

export interface AdminBooking {
  id: string;
  type: BookingType;
  tripId: string;
  tripName?: string | null;
  userId?: string | null;
  userName?: string | null;
  status: BookingStatus | string;
  bookingReference?: string | null;
  createdAt: string;
  pnr?: string | null;
  route?: string | null;
  departureDate?: string | null;
  returnDate?: string | null;
  airlineName?: string | null;
  price?: unknown;
  hotelName?: string | null;
  city?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  total?: unknown;
}

export interface AdminBookingCharge {
  id: string;
  operationId: string;
  amount: number | null;
  currency: string | null;
  status: string;
  notes: string | null;
  stripePaymentId?: string | null;
  stripeRefundId?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AdminBookingOperation {
  id: string;
  type: string;
  status: string;
  provider: string | null;
  actorUserId: string;
  actorName: string | null;
  actorSource: string;
  currency: string | null;
  paidAmount: number | null;
  feeAmount: number | null;
  refundAmount: number | null;
  certainty: string | null;
  priceBefore: number | null;
  priceAfter: number | null;
  priceDelta: number | null;
  checkInBefore: string | null;
  checkOutBefore: string | null;
  checkInAfter: string | null;
  checkOutAfter: string | null;
  path?: string | null;
  ptrUniqueId?: string | null;
  providerBookingReference: string | null;
  providerCancellationReference: string | null;
  requestPayload?: unknown;
  providerResponse?: unknown;
  expectedFeeAmount: number | null;
  feeDriftDetected: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  parentQuoteId: string | null;
  createdAt: string | null;
  completedAt: string | null;
}

export interface AdminBookingExpenseLink {
  id: string;
  title: string;
  category: string;
  status: string;
  source: string;
  expenseDate: string;
  amount: number | null;
  currency: string | null;
  updatedAt: string | null;
}

export interface AdminBookingDetail {
  type: BookingType;
  id: string;
  tripId: string;
  tripName: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  status: string;
  provider: string | null;
  bookingReference: string | null;
  createdAt: string;
  updatedAt: string;
  summary: {
    hotelCode?: number;
    hotelName?: string | null;
    city?: string | null;
    address?: string | null;
    checkIn?: string | null;
    checkOut?: string | null;
    adults?: number;
    children?: number;
    childrenAges?: number[];
    rooms?: number;
    roomName?: string | null;
    boardName?: string | null;
    holderName?: string | null;
    providerStatus?: string | null;
    cancelledAt?: string | null;
    cancellationFeeAmount?: number | null;
    cancellationRefundAmount?: number | null;
    cancellationRefundCurrency?: string | null;
    quote?: {
      selectedOptionId?: string | null;
      checkrateAt?: string | null;
      storedOptionCount?: number;
      hasCheckrateSnapshot?: boolean;
    };
    journeyType?: string | null;
    origin?: string | null;
    destination?: string | null;
    route?: string | null;
    departureDate?: string | null;
    returnDate?: string | null;
    infants?: number;
    cabinClass?: string | null;
    airlineName?: string | null;
    pnr?: string | null;
    ticketNumbers?: string[];
    ticketTimeLimit?: string | null;
    fareValidatedAt?: string | null;
    fareType?: string | null;
    validatingAirline?: string | null;
    activePtrId?: string | null;
    ticketed?: boolean;
  };
  money: {
    currency?: string | null;
    customerTotal?: number | null;
    providerSettlement?: number | null;
    providerSettlementCurrency?: string | null;
    chargesCollected?: number | null;
    chargesPending?: number | null;
    refundsPending?: number | null;
    refundsCompleted?: number | null;
    ledgerStarted?: boolean;
    lines?: Array<{ label?: string; amount?: unknown }>;
  };
  charges: AdminBookingCharge[];
  refunds: AdminBookingCharge[];
  operations: AdminBookingOperation[];
  expenses: AdminBookingExpenseLink[];
  passengers: Array<{
    name?: string | null;
    type?: string | null;
    room?: string | null;
    dateOfBirth?: string | null;
    gender?: string | null;
    nationality?: string | null;
    passportNumber?: string | null;
    passportExpiry?: string | null;
    issueCountry?: string | null;
    ticketNumber?: string | null;
  }>;
  providerPayload: unknown;
}

export interface ListBookingsParams {
  page?: number;
  pageSize?: number;
  sortOrder?: "asc" | "desc";
  type?: BookingTypeFilter;
  tripId?: string;
  userId?: string;
  status?: BookingStatus | string;
  search?: string;
  createdFrom?: string;
  createdTo?: string;
}

export const BOOKING_STATUSES: BookingStatus[] = [
  "started",
  "fare_shown",
  "fare_validated",
  "awaiting_passengers",
  "awaiting_payment",
  "rooms_shown",
  "rate_selected",
  "confirming",
  "confirmed",
  "held",
  "ticketing",
  "ticketing_failed",
  "cancelling",
  "changing",
  "changing_dates",
  "expired",
  "refunded",
  "failed",
  "cancelled",
];

export const YORI_ASSISTANT_ID = "00000000-0000-4000-a000-000000000001";
