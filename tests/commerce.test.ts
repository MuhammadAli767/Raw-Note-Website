import { test } from "node:test";
import assert from "node:assert/strict";
import { cartLines, contactSchema } from "../src/lib/commerce-types";
import { deliveryCharge, minorUnits, money } from "../src/lib/money";
import { imageType, readCheckoutForm } from "../src/lib/proof";

test("PKR prices use integer minor units", () => {
  assert.equal(minorUnits("3450.01"), 345001);
  assert.equal(minorUnits("250.5"), 25050);
  assert.equal(money(345001), "₨ 3,450.01");
  for (const value of ["-2", "1e3", "1.001", "NaN"]) assert.throws(() => minorUnits(value));
});

test("delivery thresholds include the threshold itself", () => {
  assert.equal(deliveryCharge(0, 25000, null), 0);
  assert.equal(deliveryCharge(499999, 25000, 500000), 25000);
  assert.equal(deliveryCharge(500000, 25000, 500000), 0);
  assert.equal(deliveryCharge(500000, 25000, null), 25000);
});

test("client bag input rejects invalid, excessive or repeated variants", () => {
  const line = { variantId: "c1234567890", quantity: 2 };
  assert.equal(cartLines.safeParse([line]).success, true);
  assert.equal(cartLines.safeParse([line, line]).success, false);
  assert.equal(cartLines.safeParse([{ ...line, quantity: 21 }]).success, false);
  assert.equal(cartLines.safeParse([{ ...line, quantity: 0 }]).success, false);
});

test("bank checkout requires a reference and online checkout is disabled", () => {
  const contact = { name: "Demo Person", email: "Example@Example.test", phone: "03001234567",
    city: "Lahore", address: "100 Example Road", notes: "", reference: "" };
  assert.equal(contactSchema.parse({ ...contact, method: "COD" }).email, "example@example.test");
  assert.equal(contactSchema.safeParse({ ...contact, method: "BANK_TRANSFER" }).success, false);
  assert.equal(contactSchema.safeParse({ ...contact, method: "BANK_TRANSFER", reference: "QA-104" }).success, true);
  assert.equal(contactSchema.safeParse({ ...contact, method: "ONLINE" }).success, false);
});

test("proof upload rejects unsupported formats and oversized requests", async () => {
  assert.equal(imageType(new TextEncoder().encode("<svg>test</svg>")), null);
  assert.equal(imageType(Uint8Array.from([0xff,0xd8,0xff,...Array<number>(9).fill(0)])), "image/jpeg");
  const data = new FormData();
  data.set("order", "{}");
  assert.equal((await readCheckoutForm(new Request("http://localhost", { method: "POST", body: data }))).get("order"), "{}");
  await assert.rejects(readCheckoutForm(new Request("http://localhost", { method: "POST", body: new Blob([new Uint8Array(1_600_000)]),
    headers: { "Content-Type": "multipart/form-data; boundary=example" } })), /too large/);
});

