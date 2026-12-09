import { currentAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return new Response(null, { status: 404 });
  const { id } = await params;
  const payment = await db.payment.findUnique({ where: { orderId: id }, select: { proof: true, proofType: true } });
  if (!payment?.proof || !payment.proofType) return new Response(null, { status: 404 });
  const extension = payment.proofType === "image/jpeg" ? "jpg" : payment.proofType === "image/png" ? "png" : "webp";
  return new Response(payment.proof, { headers: {
    "Content-Type": payment.proofType, "Content-Disposition": "attachment; filename=payment-proof." + extension,
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}

