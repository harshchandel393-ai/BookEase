import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing in .env file");
}

const adapter = new PrismaPg({
  connectionString,
  ssl: process.env.NODE_ENV === "production"
  ? { rejectUnauthorized: false }
  : false,
});

export const prisma = new PrismaClient({
  adapter,
});
