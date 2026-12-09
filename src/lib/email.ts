import { Resend } from "resend";

export async function sendNotice(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from) return;
  try {
    const result = await new Resend(key).emails.send({ from, to, subject, text });
    if (result.error) console.error("Resend rejected RAW NOTE message", result.error.name);
  } catch {
    console.error("RAW NOTE could not contact Resend.");
  }
}

export const orderEmail = (number: string, total: string) =>
  "Your RAW NOTE order " + number + " has been received.\n\nTotal: " + total + "\n\nThank you for shopping with RAW NOTE.";
export const statusEmail = (number: string, status: string) =>
  "The status of RAW NOTE order " + number + " is now " + status.toLowerCase() + ".";
export const paymentEmail = (number: string, status: string) =>
  "The payment status for RAW NOTE order " + number + " is now " + status.toLowerCase() + ".";

