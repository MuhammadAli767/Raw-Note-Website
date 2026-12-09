export const proofMaxBytes = 1_500_000;
export const checkoutBodyMax = proofMaxBytes + 24_000;

export function imageType(bytes: Uint8Array) {
  const signature = (offset: number, prefix: number[]) => prefix.every((byte, index) => bytes[offset + index] === byte);
  if (bytes.length >= 12 && signature(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (bytes.length >= 24 && signature(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytes.length >= 16 && signature(0, [82, 73, 70, 70]) && signature(8, [87, 69, 66, 80])) return "image/webp";
  return null;
}

export async function readBytes(request: Request, maxBytes: number) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) throw new Error("Checkout upload is too large.");
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Checkout upload is too large.");
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(parts);
}

export async function readCheckoutForm(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) throw new Error("Invalid checkout form.");
  const bytes = await readBytes(request, checkoutBodyMax);
  return new Response(bytes, { headers: { "Content-Type": contentType } }).formData();
}

