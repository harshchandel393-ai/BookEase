
import express from "express";
import { prisma } from "../prisma.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// GET AVAILABLE SERVICE CATEGORIES
router.get(
  "/categories",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const categories = await prisma.category.findMany({
        select: {
          id: true,
          name: true,
          description: true,
        },
        orderBy: {
          name: "asc",
        },
      });

      return res.json({
        success: true,
        categories,
      });
    } catch (error) {
      console.error("Fetch categories error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch categories.",
      });
    }
  }
);

// GET PROVIDER'S OWN SERVICES
router.get(
  "/",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const services = await prisma.service.findMany({
        where: {
          providerId: req.user.userId,
        },
        include: {
          category: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json({
        success: true,
        services,
      });
    } catch (error) {
      console.error("Fetch services error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch your services.",
      });
    }
  }
);

// CREATE NEW SERVICE
router.post(
  "/",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const { title, description, price, duration, location, categoryId } =
        req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof description !== "string" ||
        !description.trim() ||
        !categoryId
      ) {
        return res.status(400).json({
          success: false,
          message: "Title, description and category are required.",
        });
      }

      const servicePrice = Number(price);
      const serviceDuration = Number(duration);

      if (!Number.isFinite(servicePrice) || servicePrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid service price.",
        });
      }

      if (
        !Number.isInteger(serviceDuration) ||
        serviceDuration <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Duration must be a positive whole number in minutes.",
        });
      }

      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Selected category was not found.",
        });
      }

      const service = await prisma.service.create({
        data: {
          title: title.trim(),
          description: description.trim(),
          price: servicePrice,
          duration: serviceDuration,
          location:
            typeof location === "string" && location.trim()
              ? location.trim()
              : null,
          providerId: req.user.userId,
          categoryId,
        },
        include: {
          category: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Service created successfully.",
        service,
      });
    } catch (error) {
      console.error("Create service error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create service.",
      });
    }
  }
);


// UPDATE EXISTING SERVICE
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { title, description, price, duration, location, categoryId } =
        req.body;

      const existingService = await prisma.service.findFirst({
        where: {
          id,
          providerId: req.user.userId,
        },
      });

      if (!existingService) {
        return res.status(404).json({
          success: false,
          message: "Service not found or you do not have permission to edit it.",
        });
      }

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof description !== "string" ||
        !description.trim() ||
        !categoryId
      ) {
        return res.status(400).json({
          success: false,
          message: "Title, description and category are required.",
        });
      }

      const servicePrice = Number(price);
      const serviceDuration = Number(duration);

      if (!Number.isFinite(servicePrice) || servicePrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid service price.",
        });
      }

      if (
        !Number.isInteger(serviceDuration) ||
        serviceDuration <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Duration must be a positive whole number.",
        });
      }

      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Selected category was not found.",
        });
      }

      const service = await prisma.service.update({
        where: { id },
        data: {
          title: title.trim(),
          description: description.trim(),
          price: servicePrice,
          duration: serviceDuration,
          location:
            typeof location === "string" && location.trim()
              ? location.trim()
              : null,
          categoryId,
        },
        include: {
          category: true,
        },
      });

      return res.json({
        success: true,
        message: "Service updated successfully.",
        service,
      });
    } catch (error) {
      console.error("Update service error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update service.",
      });
    }
  }
);


// ACTIVATE / DEACTIVATE SERVICE
router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { isActive } = req.body;

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false.",
        });
      }

      const existingService = await prisma.service.findFirst({
        where: {
          id,
          providerId: req.user.userId,
        },
      });

      if (!existingService) {
        return res.status(404).json({
          success: false,
          message: "Service not found or you do not have permission.",
        });
      }

      const service = await prisma.service.update({
        where: { id },
        data: { isActive },
        include: {
          category: true,
        },
      });

      return res.json({
        success: true,
        message: isActive
          ? "Service activated successfully."
          : "Service deactivated successfully.",
        service,
      });
    } catch (error) {
      console.error("Update service status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update service status.",
      });
    }
  }
);


export default router;
