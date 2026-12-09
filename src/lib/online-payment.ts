/**
 * A selected PSP implements this server-side interface. A webhook must pass the
 * original bytes and headers through verifyWebhook before any database update.
 * Reconcile provider reference, order reference, currency and minor-unit amount
 * inside one transaction and store the provider event ID once before enabling it.
 */
export interface OnlinePaymentProvider {
  readonly name: string;
  createSession(input: { orderNumber: string; amountMinor: number; currency: "PKR"; returnUrl: string }):
    Promise<{ redirectUrl: string; providerReference: string }>;
  verifyWebhook(input: { rawBody: Uint8Array; headers: Headers }):
    Promise<{ eventId: string; orderNumber: string; amountMinor: number; currency: "PKR"; providerReference: string; status: "PAID" | "FAILED" | "REFUNDED" }>;
}

