
import express from "express";
import { prisma } from "../prisma.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// PROVIDER DASHBOARD
router.get(
  "/dashboard",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const providerId = req.user.userId;

      const [
        user,
        totalServices,
        activeServices,
        totalBookings,
        pendingBookings,
        completedBookings,
        earnings,
        recentBookings,
      ] = await Promise.all([
        prisma.user.findUnique({
          where: { id: providerId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        }),

        prisma.service.count({
          where: { providerId },
        }),

        prisma.service.count({
          where: {
            providerId,
            isActive: true,
          },
        }),

        prisma.booking.count({
          where: {
            status: {
              not: "AWAITING_PAYMENT",
            },
            service: {
              is: { providerId },
            },
          },
        }),

        prisma.booking.count({
          where: {
            status: "PENDING",
            service: {
              is: { providerId },
            },
          },
        }),

        prisma.booking.count({
          where: {
            status: "COMPLETED",
            service: {
              is: { providerId },
            },
          },
        }),

        prisma.booking.aggregate({
          where: {
            status: "COMPLETED",
            service: {
              is: { providerId },
            },
          },
          _sum: {
            totalPrice: true,
          },
        }),

        prisma.booking.findMany({
          where: {
            status: {
              not: "AWAITING_PAYMENT",
            },
            service: {
              is: { providerId },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 5,
          include: {
            customer: {
              select: {
                name: true,
                email: true,
              },
            },
            service: {
              select: {
                title: true,
                price: true,
              },
            },
          },
        }),
      ]);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Provider not found.",
        });
      }

      return res.json({
        success: true,
        user,
        stats: {
          totalServices,
          activeServices,
          totalBookings,
          pendingBookings,
          completedBookings,
          totalEarnings: earnings._sum.totalPrice || 0,
        },
        recentBookings,
      });
    } catch (error) {
      console.error("Provider dashboard error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load provider dashboard.",
      });
    }
  }
);

// GET PROVIDER PROFILE
router.get(
  "/profile",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          createdAt: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Provider not found.",
        });
      }

      return res.json({
        success: true,
        user,
      });
    } catch (error) {
      console.error("Provider profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load provider profile.",
      });
    }
  }
);

// UPDATE PROVIDER PROFILE
router.put(
  "/profile",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const { name, phone } = req.body;

      if (!name || typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name is required.",
        });
      }

      if (name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: "Name cannot exceed 100 characters.",
        });
      }

      if (
        phone !== undefined &&
        phone !== null &&
        typeof phone !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number.",
        });
      }

      const user = await prisma.user.update({
        where: { id: req.user.userId },
        data: {
          name: name.trim(),
          phone: phone?.trim() || null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          createdAt: true,
        },
      });

      return res.json({
        success: true,
        message: "Profile updated successfully.",
        user,
      });
    } catch (error) {
      console.error("Update provider profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update provider profile.",
      });
    }
  }
);

// GET ALL REVIEWS FOR PROVIDER SERVICES
router.get(
  "/reviews",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const providerId = req.user.userId;

      const reviews = await prisma.review.findMany({
        where: {
          service: {
            is: { providerId },
          },
        },
        include: {
          user: {
            select: {
              name: true,
            },
          },
          service: {
            select: {
              id: true,
              title: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const totalReviews = reviews.length;

      const averageRating =
        totalReviews > 0
          ? Number(
              (
                reviews.reduce(
                  (sum, review) => sum + review.rating,
                  0
                ) / totalReviews
              ).toFixed(1)
            )
          : 0;

      return res.json({
        success: true,
        totalReviews,
        averageRating,
        reviews,
      });
    } catch (error) {
      console.error("Provider reviews error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load provider reviews.",
      });
    }
  }
);

// GET ALL PROVIDER BOOKINGS
router.get(
  "/bookings",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const providerId = req.user.userId;

      const bookings = await prisma.booking.findMany({
        where: {
          status: {
            not: "AWAITING_PAYMENT",
          },
          service: {
            is: { providerId },
          },
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          service: {
            select: {
              id: true,
              title: true,
              price: true,
              duration: true,
              location: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json({
        success: true,
        total: bookings.length,
        bookings,
      });
    } catch (error) {
      console.error("Provider bookings error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load bookings.",
      });
    }
  }
);

// UPDATE BOOKING STATUS + CUSTOMER NOTIFICATION
router.patch(
  "/bookings/:id/status",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const providerId = req.user.userId;
      const { id } = req.params;
      const { status } = req.body;

      const allowedStatuses = [
        "CONFIRMED",
        "CANCELLED",
        "COMPLETED",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status.",
        });
      }

      const booking = await prisma.booking.findFirst({
        where: {
          id,
          service: {
            is: { providerId },
          },
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          service: {
            select: {
              title: true,
              price: true,
            },
          },
        },
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      if (
        booking.status !== "PENDING" &&
        booking.status !== "CONFIRMED"
      ) {
        return res.status(400).json({
          success: false,
          message: "This booking can no longer be updated.",
        });
      }

      if (
        status === "COMPLETED" &&
        booking.status !== "CONFIRMED"
      ) {
        return res.status(400).json({
          success: false,
          message: "Only confirmed bookings can be completed.",
        });
      }

      const updateResult = await prisma.booking.updateMany({
        where: {
          id,
          status: booking.status,
          service: {
            is: {
              providerId,
            },
          },
        },
        data: {
          status,
        },
      });

      if (updateResult.count === 0) {
        return res.status(409).json({
          success: false,
          message:
            "Booking status changed. Please refresh and try again.",
        });
      }

      const updatedBooking = await prisma.booking.findUnique({
        where: {
          id,
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          service: {
            select: {
              title: true,
              price: true,
            },
          },
        },
      });

      // NOTIFY CUSTOMER ABOUT BOOKING STATUS
      try {
        const notificationMessages = {
          CONFIRMED: {
            title: "Booking Confirmed",
            message: `Your booking for ${updatedBooking.service.title} has been confirmed by the provider.`,
          },
          CANCELLED: {
            title: "Booking Cancelled",
            message: `Your booking for ${updatedBooking.service.title} has been cancelled by the provider.`,
          },
          COMPLETED: {
            title: "Booking Completed",
            message: `Your booking for ${updatedBooking.service.title} has been marked as completed.`,
          },
        };

        const notification = notificationMessages[status];

        await prisma.notification.create({
          data: {
            userId: updatedBooking.customer.id,
            title: notification.title,
            message: notification.message,
            type: `BOOKING_${status}`,
          },
        });
      } catch (notificationError) {
        console.error(
          "Provider booking notification error:",
          notificationError
        );
      }

      return res.json({
        success: true,
        message: `Booking ${status.toLowerCase()} successfully.`,
        booking: updatedBooking,
      });
    } catch (error) {
      console.error("Update booking status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update booking status.",
      });
    }
  }
);

// GET PROVIDER EARNINGS & ANALYTICS
router.get(
  "/analytics",
  authenticateToken,
  authorizeRoles("PROVIDER"),
  async (req, res) => {
    try {
      const providerId = req.user.userId;

      const now = new Date();

      const currentMonthStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
      );

      const lastMonthStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)
      );

      const sixMonthsStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
      );

      const [
        totalEarnings,
        monthlyBookings,
        bookingStatuses,
      ] = await Promise.all([
        prisma.booking.aggregate({
          where: {
            status: "COMPLETED",
            service: {
              is: { providerId },
            },
          },
          _sum: {
            totalPrice: true,
          },
          _count: {
            _all: true,
          },
        }),

        prisma.booking.findMany({
          where: {
            status: "COMPLETED",
            bookingDate: {
              gte: sixMonthsStart,
            },
            service: {
              is: { providerId },
            },
          },
          select: {
            bookingDate: true,
            totalPrice: true,
          },
        }),

        prisma.booking.groupBy({
          by: ["status"],
          where: {
            status: {
              not: "AWAITING_PAYMENT",
            },
            service: {
              is: { providerId },
            },
          },
          _count: {
            _all: true,
          },
        }),
      ]);

      const monthlyEarnings = [];

      for (let i = 0; i < 6; i++) {
        const monthDate = new Date(
          Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth() - 5 + i,
            1
          )
        );

        const year = monthDate.getUTCFullYear();
        const month = monthDate.getUTCMonth();

        const earnings = monthlyBookings
          .filter((booking) => {
            const bookingDate = new Date(booking.bookingDate);

            return (
              bookingDate.getUTCFullYear() === year &&
              bookingDate.getUTCMonth() === month
            );
          })
          .reduce(
            (sum, booking) => sum + booking.totalPrice,
            0
          );

        monthlyEarnings.push({
          month: monthDate.toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          }),
          earnings,
        });
      }

      const thisMonthEarnings = monthlyBookings
        .filter(
          (booking) =>
            new Date(booking.bookingDate) >= currentMonthStart
        )
        .reduce(
          (sum, booking) => sum + booking.totalPrice,
          0
        );

      const lastMonthEarnings = monthlyBookings
        .filter((booking) => {
          const date = new Date(booking.bookingDate);

          return (
            date >= lastMonthStart &&
            date < currentMonthStart
          );
        })
        .reduce(
          (sum, booking) => sum + booking.totalPrice,
          0
        );

      const completedCount = totalEarnings._count._all;
      const earningsAmount = totalEarnings._sum.totalPrice || 0;

      const statusBreakdown = {
        PENDING: 0,
        CONFIRMED: 0,
        COMPLETED: 0,
        CANCELLED: 0,
      };

      bookingStatuses.forEach((item) => {
        statusBreakdown[item.status] = item._count._all;
      });

      return res.json({
        success: true,
        analytics: {
          totalEarnings: earningsAmount,
          thisMonthEarnings,
          lastMonthEarnings,
          completedBookings: completedCount,
          averageBookingValue:
            completedCount > 0
              ? Number(
                  (earningsAmount / completedCount).toFixed(2)
                )
              : 0,
          monthlyEarnings,
          bookingStatuses: statusBreakdown,
        },
      });
    } catch (error) {
      console.error("Provider analytics error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load provider analytics.",
      });
    }
  }
);

export default router;
