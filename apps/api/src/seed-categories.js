
import { prisma } from "./prisma.js";

const categories = [
  {
    name: "Home Cleaning",
    description: "Professional home and office cleaning services.",
  },
  {
    name: "Plumbing",
    description: "Plumbing repairs and installation services.",
  },
  {
    name: "Electrical",
    description: "Electrical repairs and maintenance services.",
  },
  {
    name: "Beauty & Salon",
    description: "Personal grooming and salon services.",
  },
  {
    name: "Appliance Repair",
    description: "Repair and maintenance of home appliances.",
  },
  {
    name: "Photography",
    description: "Professional photography services.",
  },
  {
    name: "Fitness & Yoga",
    description: "Personal fitness and yoga sessions.",
  },
  {
    name: "Tutoring",
    description: "Academic tutoring and educational services.",
  },
  {
    name: "Pest Control",
    description: "Home and office pest control services.",
  },
  {
    name: "Event Services",
    description: "Event planning and event management services.",
  },
];

try {
  await prisma.category.createMany({
    data: categories,
    skipDuplicates: true,
  });

  console.log("BookEase service categories created successfully.");
} catch (error) {
  console.error("Category seeding failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
