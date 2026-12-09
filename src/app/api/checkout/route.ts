import { z } from "zod";
import { cartLines, contactSchema } from "@/lib/commerce-types";
import { CheckoutError, createOrder, quote } from "@/lib/checkout";
import { orderEmail, sendNotice } from "@/lib/email";
import { money } from "@/lib/money";
import { clientKey, allowRate } from "@/lib/rate-limit";
import { imageType, proofMaxBytes, readBytes, readCheckoutForm } from "@/lib/proof";

const orderData = z.object({ requestKey: z.uuid(), checkoutHash: z.string().regex(/^[a-f0-9]{64}$/), lines: cartLines, contact: contactSchema });
const options = { headers: { "Cache-Control": "no-store" } };
const errorResponse = (message: string, status: number) => Response.json({ error: message }, { ...options, status });

export async function POST(request: Request) {
  const configured = process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL;
  const allowedOrigin = configured ? new URL(configured).origin : new URL(request.url).origin;
  const origin = request.headers.get("origin");
  if (origin && origin !== allowedOrigin) return errorResponse("Invalid checkout origin.", 403);

  try {
    const key = clientKey(request.headers);
    if (request.headers.get("content-type")?.startsWith("application/json")) {
      if (!(await allowRate("checkout-quote", key, 120, 60_000))) return errorResponse("Please try again in a minute.", 429);
      let body: string;
      try { body = (await readBytes(request, 8_000)).toString("utf8"); }
      catch { return errorResponse("Invalid bag.", 400); }
      const data = cartLines.safeParse(JSON.parse(body));
      if (!data.success) return errorResponse("Check the items in your bag.", 400);
      const { settings: _settings, ...result } = await quote(data.data);
      return Response.json(result, options);
    }

    if (!(await allowRate("checkout-order", key, 20, 60_000))) return errorResponse("Please try again in a minute.", 429);
    let form: FormData;
    try { form = await readCheckoutForm(request); }
    catch { return errorResponse("Upload a JPEG, PNG or WebP proof of 1.5 MB or smaller.", 400); }
    const input = orderData.safeParse(JSON.parse(String(form.get("order"))));
    if (!input.success) return errorResponse("Check your checkout and delivery details.", 400);
    const attachment = form.get("proof");
    let proof: { type: string; bytes: Uint8Array<ArrayBuffer> } | undefined;
    if (attachment instanceof File && attachment.size && input.data.contact.method === "BANK_TRANSFER") {
      if (attachment.size > proofMaxBytes) return errorResponse("Payment proof must be 1.5 MB or smaller.", 400);
      const bytes = new Uint8Array(await attachment.arrayBuffer());
      const type = imageType(bytes);
      if (!type || type !== attachment.type) return errorResponse("Use a valid JPEG, PNG or WebP image.", 400);
      proof = { type, bytes };
    }
    const result = await createOrder({ ...input.data, proof });
    if (result.created) await sendNotice(input.data.contact.email, "RAW NOTE order " + result.number, orderEmail(result.number, money(result.total)));
    return Response.json({ receipt: result.id, number: result.number }, { ...options, status: result.created ? 201 : 200 });
  } catch (error) {
    if (error instanceof CheckoutError) return errorResponse(error.message, 409);
    if (error instanceof SyntaxError) return errorResponse("Invalid request.", 400);
    console.error("RAW NOTE checkout failed", error instanceof Error ? error.name : "unknown");
    return errorResponse("Checkout is temporarily unavailable. Please try again.", 503);
  }
}


