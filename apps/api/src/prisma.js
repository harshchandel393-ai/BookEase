import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing in .env file");
}

const adapter = new PrismaPg({
  connectionString,
  ssl: {
    rejectUnauthorized: true,
  },
});

export const prisma = new PrismaClient({
  adapter,
});
