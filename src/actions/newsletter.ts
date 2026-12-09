"use server";

import { headers } from "next/headers";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { storeSettings } from "@/lib/store";
import { allowRate, clientKey } from "@/lib/rate-limit";
import { sendNotice } from "@/lib/email";

export async function subscribe(_: { message: string; error: boolean }, data: FormData) {
  const email = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(data.get("email"));
  if (!email.success) return { error: true, message: "Enter a valid email address." };
  try {
    if (!(await storeSettings()).newsletterEnabled) return { error: true, message: "Newsletter sign-ups are closed." };
    if (!(await allowRate("newsletter", clientKey(await headers()), 15, 60_000))) return { error: true, message: "Please try again in a minute." };
    try {
      await db.newsletterSubscriber.create({ data: { email: email.data } });
      await sendNotice(email.data, "You're subscribed to RAW NOTE", "Thank you for subscribing to Notes from RAW NOTE.");
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
    }
    return { error: false, message: "You’re on the RAW NOTE mailing list." };
  } catch {
    return { error: true, message: "Could not subscribe right now. Please try again." };
  }
}


