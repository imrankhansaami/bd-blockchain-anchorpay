export interface AnchorPayOptions {
  apiKey: string;
  /** Defaults to https://api.bdblockchainanchorpay.dev/v1 */
  baseUrl?: string;
  /** Inject a fetch implementation for tests or non-standard runtimes. */
  fetch?: typeof fetch;
}

export interface PaymentCreateInput {
  reference: string;
  amount_minor: number;
  currency?: "BDT";
  description?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  store_id?: string;
  success_url?: string;
  cancel_url?: string;
  metadata?: Record<string, unknown>;
}

export interface Payment {
  id: string;
  reference: string;
  amount_minor: number;
  fee_minor: number;
  net_minor: number;
  currency: string;
  status: string;
  checkout_url: string;
  method?: string | null;
  paid_at?: string | null;
  created_at: string;
  [key: string]: unknown;
}

export interface RefundInput {
  amount_minor?: number;
  reason?: string;
}

export interface Settlement {
  id: string;
  batch_id: string;
  status: string;
  net_minor: number;
  item_count: number;
  merkle_root?: string | null;
  anchor_tx_hash?: string | null;
  chain_mode?: string | null;
  [key: string]: unknown;
}

export interface SettlementProof {
  settlement_id: string;
  batch_id: string;
  merkle_root: string;
  leaf: string;
  proof: string[];
  chain_mode: string;
  verified_onchain?: boolean | null;
  [key: string]: unknown;
}

export interface EscrowCreateInput {
  order_id: string;
  buyer_name: string;
  buyer_email?: string;
  seller_name: string;
  seller_email?: string;
  amount_minor: number;
  fee_minor?: number;
  release_after_hours?: number;
  metadata?: Record<string, unknown>;
}

export interface Escrow {
  id: string;
  order_id: string;
  status: string;
  amount_minor: number;
  fee_minor: number;
  onchain_order_id: string;
  [key: string]: unknown;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export class AnchorPayError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "AnchorPayError";
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  idempotencyKey?: string;
};

export class AnchorPay {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: AnchorPayOptions) {
    if (!options.apiKey) throw new Error("apiKey is required");
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? "https://api.bdblockchainanchorpay.dev/v1").replace(/\/+$/, "");
    this.fetchImpl = options.fetch ?? fetch;
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = {
      "X-API-Key": this.apiKey,
      Accept: "application/json",
    };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;

    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    const text = await response.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }

    if (!response.ok) {
      const payload = body as { detail?: string; code?: string } | null;
      throw new AnchorPayError(
        payload?.detail ?? `Request failed with ${response.status}`,
        response.status,
        payload?.code,
      );
    }
    return body as T;
  }

  private query(params: Record<string, string | number | undefined>): string {
    const entries = Object.entries(params).filter(([, value]) => value !== undefined);
    if (!entries.length) return "";
    return `?${entries.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`).join("&")}`;
  }

  createPayment(input: PaymentCreateInput, idempotencyKey?: string): Promise<Payment> {
    return this.request<Payment>("/payments", {
      method: "POST",
      body: input,
      idempotencyKey,
    });
  }

  getPayment(paymentId: string): Promise<Payment> {
    return this.request<Payment>(`/payments/${encodeURIComponent(paymentId)}`);
  }

  listPayments(
    params: { status?: string; method?: string; q?: string; page?: number; page_size?: number } = {},
  ): Promise<Paginated<Payment>> {
    return this.request<Paginated<Payment>>(`/payments${this.query(params)}`);
  }

  refundPayment(paymentId: string, input: RefundInput = {}): Promise<unknown> {
    return this.request(`/payments/${encodeURIComponent(paymentId)}/refund`, {
      method: "POST",
      body: input,
    });
  }

  createPaymentLink(input: PaymentCreateInput): Promise<Payment> {
    return this.request<Payment>("/payment-links", { method: "POST", body: input });
  }

  createSettlement(speed: "t0" | "t1" | "t2" = "t1"): Promise<Settlement> {
    return this.request<Settlement>("/settlements", { method: "POST", body: { speed } });
  }

  listSettlements(
    params: { status?: string; page?: number; page_size?: number } = {},
  ): Promise<Paginated<Settlement>> {
    return this.request<Paginated<Settlement>>(`/settlements${this.query(params)}`);
  }

  getSettlement(settlementId: string): Promise<Settlement> {
    return this.request<Settlement>(`/settlements/${encodeURIComponent(settlementId)}`);
  }

  getSettlementProof(settlementId: string, paymentId: string): Promise<SettlementProof> {
    return this.request<SettlementProof>(
      `/settlements/${encodeURIComponent(settlementId)}/proof/${encodeURIComponent(paymentId)}`,
    );
  }

  getBalance(): Promise<{ currency: string; available_minor: number; merchant_id: string }> {
    return this.request("/balance");
  }

  createEscrow(input: EscrowCreateInput): Promise<Escrow> {
    return this.request<Escrow>("/escrows", { method: "POST", body: input });
  }

  getEscrow(escrowId: string): Promise<Escrow> {
    return this.request<Escrow>(`/escrows/${encodeURIComponent(escrowId)}`);
  }

  releaseEscrow(escrowId: string): Promise<Escrow> {
    return this.request<Escrow>(`/escrows/${encodeURIComponent(escrowId)}/release`, {
      method: "POST",
    });
  }

  refundEscrow(escrowId: string): Promise<Escrow> {
    return this.request<Escrow>(`/escrows/${encodeURIComponent(escrowId)}/refund`, {
      method: "POST",
      body: {},
    });
  }
}

export default AnchorPay;
