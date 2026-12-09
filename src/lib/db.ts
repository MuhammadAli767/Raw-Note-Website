import { PrismaClient } from "@prisma/client";

const runtime = globalThis as typeof globalThis & { rawNoteDb?: PrismaClient };
export const db = runtime.rawNoteDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") runtime.rawNoteDb = db;

