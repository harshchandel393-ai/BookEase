
import express from "express";
import { prisma } from "../prisma.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// GET ALL NOTIFICATIONS
router.get(
  "/",
  authenticateToken,
  authorizeRoles("CUSTOMER", "PROVIDER"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      const [notifications, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),

        prisma.notification.count({
          where: {
            userId,
            isRead: false,
          },
        }),
      ]);

      return res.json({
        success: true,
        unreadCount,
        totalNotifications: notifications.length,
        notifications,
      });
    } catch (error) {
      console.error("Get notifications error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch notifications.",
      });
    }
  }
);

// MARK SINGLE NOTIFICATION AS READ
router.patch(
  "/:id/read",
  authenticateToken,
  authorizeRoles("CUSTOMER", "PROVIDER"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.userId;

      const notification = await prisma.notification.findFirst({
        where: {
          id,
          userId,
        },
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: "Notification not found.",
        });
      }

      const updatedNotification =
        await prisma.notification.update({
          where: { id },
          data: { isRead: true },
        });

      return res.json({
        success: true,
        message: "Notification marked as read.",
        notification: updatedNotification,
      });
    } catch (error) {
      console.error("Mark notification read error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update notification.",
      });
    }
  }
);

// MARK ALL NOTIFICATIONS AS READ
router.patch(
  "/read-all",
  authenticateToken,
  authorizeRoles("CUSTOMER", "PROVIDER"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      const result = await prisma.notification.updateMany({
        where: {
          userId,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });

      return res.json({
        success: true,
        message: "All notifications marked as read.",
        updatedCount: result.count,
      });
    } catch (error) {
      console.error("Mark all notifications read error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update notifications.",
      });
    }
  }
);

export default router;
