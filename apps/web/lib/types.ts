export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "ops" | "merchant" | "auditor";
  is_active: boolean;
  created_at: string;
}

export interface Store {
  id: string;
  name: string;
  domain?: string | null;
  status: string;
  brand_color: string;
  support_email?: string | null;
  support_phone?: string | null;
}

export interface Merchant {
  id: string;
  legal_name: string;
  display_name: string;
  slug: string;
  country: string;
  business_type: string;
  website?: string | null;
  status: "pending" | "active" | "suspended";
  kyc_status: "not_started" | "pending" | "approved" | "rejected";
  kyc_hash?: string | null;
  kyc_note?: string | null;
  payout_bank?: string | null;
  payout_account_name?: string | null;
  payout_account_masked?: string | null;
  card_fee_bps: number;
  mfs_fee_bps: number;
  bank_fee_bps: number;
  card_intl_fee_bps: number;
  settlement_speed: "t0" | "t1" | "t2";
  reserve_bps: number;
  created_at: string;
  stores: Store[];
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
  merchant: Merchant | null;
}

export interface MeResponse {
  user: User;
  merchant: Merchant | null;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  environment: "test" | "live";
  last_used_at?: string | null;
  created_at: string;
  revoked_at?: string | null;
  key?: string;
}

export interface PaymentEvent {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface Refund {
  id: string;
  amount_minor: number;
  fee_reversed_minor: number;
  status: string;
  reason?: string | null;
  processed_at?: string | null;
  created_at: string;
}

export type PaymentStatus =
  | "created"
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded"
  | "expired";

export interface Payment {
  id: string;
  reference: string;
  description?: string | null;
  amount_minor: number;
  fee_minor: number;
  net_minor: number;
  refunded_minor: number;
  fee_refunded_minor: number;
  currency: string;
  method?: string | null;
  channel?: string | null;
  status: PaymentStatus;
  risk_score: number;
  risk_flags: string[];
  checkout_url?: string | null;
  success_url?: string | null;
  cancel_url?: string | null;
  metadata: Record<string, unknown>;
  expires_at: string;
  paid_at?: string | null;
  created_at: string;
  customer_name?: string | null;
  customer_email?: string | null;
}

export interface PaymentDetail extends Payment {
  events: PaymentEvent[];
  refunds: Refund[];
}

export interface SettlementItem {
  id: string;
  payment_id: string;
  position: number;
  gross_minor: number;
  fee_minor: number;
  net_minor: number;
  leaf_hash: string;
}

export interface Settlement {
  id: string;
  batch_id: string;
  status: "pending" | "anchored" | "paid" | "failed";
  speed: "t0" | "t1" | "t2";
  currency: string;
  gross_minor: number;
  fee_minor: number;
  refund_minor: number;
  net_minor: number;
  item_count: number;
  period_start: string;
  period_end: string;
  bank_reference?: string | null;
  merkle_root?: string | null;
  anchor_tx_hash?: string | null;
  anchor_block?: number | null;
  chain_mode?: string | null;
  anchored_at?: string | null;
  paid_at?: string | null;
  failure_reason?: string | null;
  created_at: string;
}

export interface SettlementDetail extends Settlement {
  items: SettlementItem[];
}

export interface SettlementProof {
  settlement_id: string;
  batch_id: string;
  merkle_root: string;
  leaf: string;
  proof: string[];
  contract_address?: string | null;
  tx_hash?: string | null;
  block_number?: number | null;
  chain_mode: string;
  verified_onchain?: boolean | null;
  payment_id: string;
  amount_minor: number;
  net_minor: number;
  currency: string;
  anchored_at?: string | null;
}

export interface Dispute {
  id: string;
  reason: string;
  status: string;
  resolution_notes?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

export interface Escrow {
  id: string;
  order_id: string;
  onchain_order_id: string;
  buyer_name: string;
  buyer_email?: string | null;
  seller_name: string;
  seller_email?: string | null;
  amount_minor: number;
  fee_minor: number;
  currency: string;
  status: "created" | "funded" | "released" | "refunded" | "disputed" | "resolved";
  release_after: string;
  chain_mode: string;
  funding_tx_hash?: string | null;
  resolution_tx_hash?: string | null;
  metadata: Record<string, unknown>;
  funded_at?: string | null;
  released_at?: string | null;
  created_at: string;
  disputes?: Dispute[];
}

export interface FxQuote {
  id: string;
  from_currency: string;
  to_currency: string;
  amount_minor: number;
  rate: number;
  fee_minor: number;
  receive_amount_minor: number;
  corridor: string;
  expires_at: string;
}

export interface Payout {
  id: string;
  reference: string;
  amount_minor: number;
  fee_minor: number;
  currency: string;
  destination_type: string;
  destination_name: string;
  destination_masked?: string | null;
  corridor?: string | null;
  fx_rate?: number | null;
  receive_amount_minor?: number | null;
  receive_currency?: string | null;
  status: "pending" | "processing" | "paid" | "failed";
  details: Record<string, unknown>;
  created_at: string;
  paid_at?: string | null;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  status: string;
  created_at: string;
  secret?: string;
}

export interface WebhookDelivery {
  id: string;
  event: string;
  status: "pending" | "delivered" | "failed";
  attempts: number;
  response_code?: number | null;
  response_body?: string | null;
  next_retry_at?: string | null;
  delivered_at?: string | null;
  created_at: string;
}

export interface ChainStatus {
  mode: "simulated" | "rpc";
  healthy: boolean;
  chain_id?: number | null;
  block_number?: number | null;
  registry_address?: string | null;
  anchored_batches?: number | null;
  message: string;
}

export interface SeriesPoint {
  date: string;
  volume_minor: number;
  fees_minor: number;
  payments: number;
}

export interface DashboardOverview {
  currency: string;
  volume_minor_30d: number;
  net_revenue_minor_30d: number;
  payment_count_30d: number;
  success_rate: number;
  pending_settlement_minor: number;
  escrow_locked_minor: number;
  anchored_batches: number;
  series: SeriesPoint[];
  recent_payments: Payment[];
  settlements: Settlement[];
  chain: ChainStatus;
  merchant_status: string;
  kyc_status: string;
}

export interface Balance {
  currency: string;
  available_minor: number;
  in_settlement_minor: number;
  lifetime_net_minor: number;
}

export interface CheckoutSession {
  payment_id: string;
  reference: string;
  description?: string | null;
  amount_minor: number;
  currency: string;
  status: PaymentStatus;
  merchant_name: string;
  store_name: string;
  brand_color: string;
  support_email?: string | null;
  support_phone?: string | null;
  methods: { id: string; label: string; channel: string; description: string }[];
  expires_at: string;
  customer_name?: string | null;
}

export interface CheckoutResult {
  status: string;
  payment_id: string;
  message: string;
  redirect_url?: string | null;
  receipt_id?: string | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminOverview {
  merchants_total: number;
  merchants_pending: number;
  volume_minor_30d: number;
  fees_minor_30d: number;
  payments_today: number;
  settlements_pending: number;
  anchored_batches: number;
  chain: ChainStatus;
  recent_merchants: {
    id: string;
    legal_name: string;
    display_name: string;
    status: string;
    kyc_status: string;
    created_at: string;
    owner_email?: string | null;
    volume_minor: number;
    fees_minor: number;
  }[];
  recent_audit: {
    id: string;
    action: string;
    entity_type: string;
    entity_id?: string | null;
    actor_type: string;
    created_at: string;
  }[];
}

export interface MerchantAdmin {
  id: string;
  legal_name: string;
  display_name: string;
  slug: string;
  status: string;
  kyc_status: string;
  business_type: string;
  website?: string | null;
  created_at: string;
  approved_at?: string | null;
  owner_email?: string | null;
  volume_minor: number;
  fees_minor: number;
}

export interface PublicStatus {
  status: "operational" | "degraded" | "outage";
  updated_at: string;
  components: { name: string; status: string; description: string }[];
  incidents: {
    id: string;
    title: string;
    status: string;
    started_at: string;
    resolved_at?: string;
    summary: string;
  }[];
}

export interface PublicStats {
  merchants_active: number;
  volume_minor_30d: number;
  payments_30d: number;
  anchored_batches: number;
  chain: ChainStatus;
  currency: string;
}
