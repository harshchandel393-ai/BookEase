import { prisma } from "./prisma.js";

try {
  const result = await prisma.$queryRaw`SELECT 1 AS connected`;

  console.log("Database connection successful!");
  console.log(result);
} catch (error) {
  console.error("Database connection failed:");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}