
import express from "express";

import { prisma } from "../prisma.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

const router = express.Router();



// ADMIN DASHBOARD OVERVIEW
router.get(
  "/dashboard",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const [
        totalCustomers,
        totalProviders,
        totalServices,
        activeServices,
        inactiveServices,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        completedBookings,
        cancelledBookings,
        revenue,
        
        recentBookings,
      ] = await Promise.all([
        prisma.user.count({
          where: { role: "CUSTOMER" },
        }),

        prisma.user.count({
          where: { role: "PROVIDER" },
        }),

        prisma.service.count(),

        prisma.service.count({
          where: { isActive: true },
        }),

        prisma.service.count({
          where: { isActive: false },
        }),

        prisma.booking.count(),

        prisma.booking.count({
          where: { status: "PENDING" },
        }),

        prisma.booking.count({
          where: { status: "CONFIRMED" },
        }),

        prisma.booking.count({
          where: { status: "COMPLETED" },
        }),

        prisma.booking.count({
          where: { status: "CANCELLED" },
        }),

        prisma.booking.aggregate({
          where: { status: "COMPLETED" },
          _sum: { totalPrice: true },
        }),

        

        prisma.booking.findMany({
          take: 5,
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
          select: {
            id: true,
            bookingDate: true,
            status: true,
            totalPrice: true,

            customer: {
              select: {
                name: true,
                email: true,
              },
            },

            service: {
  select: {
    title: true,
  },
},
          },
        }),
      ]);

      return res.json({
        success: true,

        stats: {
          totalCustomers,
          totalProviders,
          totalServices,
          activeServices,
          inactiveServices,
          totalBookings,
          pendingBookings,
          confirmedBookings,
          completedBookings,
          cancelledBookings,
          completedBookingCount: completedBookings,
          totalRevenue: revenue._sum.totalPrice || 0,
        },

        recentBookings,
      });
    } catch (error) {
      console.error("Admin dashboard error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load admin dashboard.",
      });
    }
  }
);



// GET ALL USERS - PAGINATION, SEARCH AND ROLE FILTER
router.get(
  "/users",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const page = Number.parseInt(req.query.page, 10) || 1;
      const limit = Number.parseInt(req.query.limit, 10) || 10;

      const search =
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : "";

      const role =
        typeof req.query.role === "string"
          ? req.query.role.toUpperCase()
          : "ALL";

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid pagination parameters.",
        });
      }

      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search cannot exceed 100 characters.",
        });
      }

      const allowedRoles = ["ALL", "CUSTOMER", "PROVIDER", "ADMIN"];

      if (!allowedRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role filter.",
        });
      }

      const where = {
        ...(role !== "ALL" ? { role } : {}),
        ...(search
          ? {
              OR: [
                {
                  name: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  email: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      };

      const [users, totalUsers] = await prisma.$transaction([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.user.count({ where }),
      ]);

      const totalPages = Math.max(1, Math.ceil(totalUsers / limit));

      return res.json({
        success: true,
        totalUsers,
        currentPage: page,
        totalPages,
        limit,
        users,
      });
    } catch (error) {
      console.error("Admin users error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to fetch users.",
      });
    }
  }
);

// UPDATE USER ACCOUNT STATUS + ACTIVITY LOG
router.patch(
  "/users/:id/status",
  authenticateToken,
  authorizeRoles("ADMIN"),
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

      if (id === req.user.userId && !isActive) {
        return res.status(400).json({
          success: false,
          message: "You cannot deactivate your own admin account.",
        });
      }

      const targetUser = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      if (!targetUser) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      if (targetUser.role === "ADMIN" && !isActive) {
        return res.status(403).json({
          success: false,
          message: "Admin accounts cannot be deactivated through this action.",
        });
      }

      if (targetUser.isActive === isActive) {
        return res.json({
          success: true,
          message: `User is already ${isActive ? "active" : "inactive"}.`,
          user: targetUser,
        });
      }

      const updatedUser = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id },
          data: { isActive },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
          },
        });

        await tx.activityLog.create({
          data: {
            action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
            details: `User ${user.name} (${user.email}) was ${
              isActive ? "activated" : "deactivated"
            }.`,
            adminId: req.user.userId,
          },
        });

        return user;
      });

      return res.json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully.`,
        user: updatedUser,
      });
    } catch (error) {
      console.error("Admin user status error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to update user status.",
      });
    }
  }
);

// GET ALL SERVICES - PAGINATION, SEARCH AND FILTERS
router.get(
  "/services",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);
      const search = String(req.query.search ?? "").trim();
      const categoryId = String(req.query.categoryId ?? "ALL");
      const status = String(req.query.status ?? "ALL").toUpperCase();

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid page or limit. Limit must be between 1 and 100.",
        });
      }

      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search cannot exceed 100 characters.",
        });
      }

      if (!["ALL", "ACTIVE", "INACTIVE"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid service status filter.",
        });
      }

      const where = {};

      if (search) {
        where.OR = [
          {
            title: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: search,
              mode: "insensitive",
            },
          },
        ];
      }

      if (categoryId !== "ALL") {
        where.categoryId = categoryId;
      }

      if (status === "ACTIVE") {
        where.isActive = true;
      } else if (status === "INACTIVE") {
        where.isActive = false;
      }

      const [
        services,
        totalFilteredServices,
        totalServices,
        activeServices,
        inactiveServices,
        categories,
      ] = await prisma.$transaction([
        prisma.service.findMany({
          where,
          include: {
            provider: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            category: {
              select: {
                name: true,
              },
            },
            _count: {
              select: {
                bookings: true,
                reviews: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.service.count({ where }),
        prisma.service.count(),
        prisma.service.count({ where: { isActive: true } }),
        prisma.service.count({ where: { isActive: false } }),
        prisma.category.findMany({
          select: {
            id: true,
            name: true,
          },
          orderBy: { name: "asc" },
        }),
      ]);

      return res.json({
        success: true,
        totalServices,
        activeServices,
        inactiveServices,
        totalFilteredServices,
        currentPage: page,
        totalPages: Math.max(
          1,
          Math.ceil(totalFilteredServices / limit)
        ),
        limit,
        categories,
        services,
      });
    } catch (error) {
      console.error("Admin services error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to fetch services.",
      });
    }
  }
);

// UPDATE SERVICE STATUS + ACTIVITY LOG
router.patch(
  "/services/:id/status",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const { isActive } = req.body;
      const { id } = req.params;

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false.",
        });
      }

      const existingService = await prisma.service.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          isActive: true,
        },
      });

      if (!existingService) {
        return res.status(404).json({
          success: false,
          message: "Service not found.",
        });
      }

      if (existingService.isActive === isActive) {
        return res.json({
          success: true,
          message: `Service is already ${isActive ? "active" : "inactive"}.`,
          service: existingService,
        });
      }

      const updatedService = await prisma.$transaction(async (tx) => {
        const service = await tx.service.update({
          where: { id },
          data: { isActive },
        });

        await tx.activityLog.create({
          data: {
            action: isActive
              ? "SERVICE_ACTIVATED"
              : "SERVICE_DEACTIVATED",
            details: `Service "${service.title}" (${service.id}) was ${
              isActive ? "activated" : "deactivated"
            }.`,
            adminId: req.user.userId,
          },
        });

        return service;
      });

      return res.json({
        success: true,
        message: `Service ${isActive ? "activated" : "deactivated"} successfully.`,
        service: updatedService,
      });
    } catch (error) {
      console.error("Admin service status error:", error);

      if (error.code === "P2025") {
        return res.status(404).json({
          success: false,
          message: "Service not found.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to update service status.",
      });
    }
  }
);

// GET ALL BOOKINGS - PAGINATION, SEARCH, STATUS FILTER AND GLOBAL COUNTS
router.get(
  "/bookings",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);

      const search =
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : "";

      const status =
        typeof req.query.status === "string"
          ? req.query.status.toUpperCase()
          : "ALL";

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid page or limit. Limit must be between 1 and 100.",
        });
      }

      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search cannot exceed 100 characters.",
        });
      }

      const allowedStatuses = [
        "ALL",
        "PENDING",
        "CONFIRMED",
        "COMPLETED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status filter.",
        });
      }

      const where = {
        ...(status !== "ALL" ? { status } : {}),
        ...(search
          ? {
              OR: [
                {
                  id: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  customer: {
                    is: {
                      OR: [
                        {
                          name: {
                            contains: search,
                            mode: "insensitive",
                          },
                        },
                        {
                          email: {
                            contains: search,
                            mode: "insensitive",
                          },
                        },
                      ],
                    },
                  },
                },
                {
                  service: {
                    is: {
                      OR: [
                        {
                          title: {
                            contains: search,
                            mode: "insensitive",
                          },
                        },
                        {
                          provider: {
                            is: {
                              OR: [
                                {
                                  name: {
                                    contains: search,
                                    mode: "insensitive",
                                  },
                                },
                                {
                                  email: {
                                    contains: search,
                                    mode: "insensitive",
                                  },
                                },
                              ],
                            },
                          },
                        },
                      ],
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [
        bookings,
        totalFilteredBookings,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        completedBookings,
        cancelledBookings,
      ] = await prisma.$transaction([
        prisma.booking.findMany({
          where,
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
              include: {
                provider: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                  },
                },
                category: {
                  select: { name: true },
                },
              },
            },
          },
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
          skip: (page - 1) * limit,
          take: limit,
        }),

        prisma.booking.count({ where }),

        prisma.booking.count(),

        prisma.booking.count({
          where: { status: "PENDING" },
        }),

        prisma.booking.count({
          where: { status: "CONFIRMED" },
        }),

        prisma.booking.count({
          where: { status: "COMPLETED" },
        }),

        prisma.booking.count({
          where: { status: "CANCELLED" },
        }),
      ]);

      const totalPages = Math.max(
        1,
        Math.ceil(totalFilteredBookings / limit)
      );

      return res.json({
        success: true,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        completedBookings,
        cancelledBookings,
        totalFilteredBookings,
        currentPage: page,
        totalPages,
        limit,
        bookings,
      });
    } catch (error) {
      console.error("Admin bookings error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to fetch bookings.",
      });
    }
  }
);

// UPDATE BOOKING STATUS + ACTIVITY LOG + CUSTOMER NOTIFICATION
router.patch(
  "/bookings/:id/status",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const allowedStatuses = [
        "CONFIRMED",
        "COMPLETED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status.",
        });
      }

      const booking = await prisma.booking.findUnique({
        where: { id },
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

      const allowedTransitions = {
        PENDING: ["CONFIRMED", "CANCELLED"],
        CONFIRMED: ["COMPLETED", "CANCELLED"],
        COMPLETED: [],
        CANCELLED: [],
      };

      if (!allowedTransitions[booking.status]?.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot change booking from ${booking.status} to ${status}.`,
        });
      }

      const updatedBooking = await prisma.$transaction(async (tx) => {
        const updateResult = await tx.booking.updateMany({
          where: {
            id,
            status: booking.status,
          },
          data: { status },
        });

        if (updateResult.count === 0) {
          throw new Error("BOOKING_STATUS_CONFLICT");
        }

        const updated = await tx.booking.findUnique({
          where: { id },
          include: {
            customer: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            service: {
              include: {
                provider: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        });

        if (!updated) {
          throw new Error("BOOKING_NOT_FOUND");
        }

        await tx.activityLog.create({
          data: {
            action: `BOOKING_${status}`,
            details: `Booking ${id} for ${booking.customer.name} (${booking.customer.email}), service "${booking.service.title}", was changed from ${booking.status} to ${status}.`,
            adminId: req.user.userId,
          },
        });

        return updated;
      });

      try {
        const notificationMessages = {
          CONFIRMED: {
            title: "Booking Confirmed",
            message: `Your booking for ${updatedBooking.service.title} has been confirmed by the admin.`,
          },
          COMPLETED: {
            title: "Booking Completed",
            message: `Your booking for ${updatedBooking.service.title} has been marked as completed.`,
          },
          CANCELLED: {
            title: "Booking Cancelled",
            message: `Your booking for ${updatedBooking.service.title} has been cancelled by the admin.`,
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
          "Admin booking notification error:",
          notificationError
        );
      }

      return res.json({
        success: true,
        message: `Booking ${status.toLowerCase()} successfully.`,
        booking: updatedBooking,
      });
    } catch (error) {
      if (error.message === "BOOKING_STATUS_CONFLICT") {
        return res.status(409).json({
          success: false,
          message: "Booking status changed. Please refresh and try again.",
        });
      }

      if (error.message === "BOOKING_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      console.error("Admin booking status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update booking status.",
      });
    }
  }
);

// DELETE REVIEW + ACTIVITY LOG
router.delete(
  "/reviews/:id",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const { id } = req.params;

      const review = await prisma.review.findUnique({
        where: { id },
        select: {
          id: true,
          rating: true,
          comment: true,
          userId: true,
          serviceId: true,
        },
      });

      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found.",
        });
      }

      await prisma.$transaction(async (tx) => {
        await tx.review.delete({ where: { id } });

        await tx.activityLog.create({
          data: {
            action: "REVIEW_DELETED",
            details: `Review ${review.id} with rating ${review.rating}/5 was deleted. Customer ID: ${review.userId}, Service ID: ${review.serviceId}.`,
            adminId: req.user.userId,
          },
        });
      });

      return res.json({
        success: true,
        message: "Review deleted successfully.",
        deletedReview: review,
      });
    } catch (error) {
      console.error("Admin delete review error:", error);

      if (error.code === "P2025") {
        return res.status(404).json({
          success: false,
          message: "Review not found.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to delete review.",
      });
    }
  }
);


// GET ADMIN ACTIVITY LOGS - PAGINATION AND SEARCH

router.get(
  "/activity-logs",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);

      const search =
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : "";

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid page or limit. Limit must be between 1 and 100.",
        });
      }

      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search cannot exceed 100 characters.",
        });
      }

      const where = search
        ? {
            OR: [
              {
                action: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                details: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                admin: {
                  is: {
                    OR: [
                      {
                        name: {
                          contains: search,
                          mode: "insensitive",
                        },
                      },
                      {
                        email: {
                          contains: search,
                          mode: "insensitive",
                        },
                      },
                    ],
                  },
                },
              },
            ],
          }
        : {};

      const [
        activityLogs,
        totalFilteredLogs,
        totalLogs,
      ] = await prisma.$transaction([
        prisma.activityLog.findMany({
          where,
          include: {
            admin: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
          skip: (page - 1) * limit,
          take: limit,
        }),

        prisma.activityLog.count({ where }),

        prisma.activityLog.count(),
      ]);

      return res.json({
        success: true,
        totalLogs,
        totalFilteredLogs,
        currentPage: page,
        totalPages: Math.max(
          1,
          Math.ceil(totalFilteredLogs / limit)
        ),
        limit,
        activityLogs,
      });
    } catch (error) {
      console.error("Admin activity logs error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch activity logs.",
      });
    }
  }
);



// GET ALL REVIEWS - PAGINATION, SEARCH, RATING FILTER AND GLOBAL STATS
router.get(
  "/reviews",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res) => {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);

      const search =
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : "";

      const rating =
        typeof req.query.rating === "string"
          ? req.query.rating.toUpperCase()
          : "ALL";

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid page or limit. Limit must be between 1 and 100.",
        });
      }

      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search cannot exceed 100 characters.",
        });
      }

      const allowedRatings = ["ALL", "1", "2", "3", "4", "5"];

      if (!allowedRatings.includes(rating)) {
        return res.status(400).json({
          success: false,
          message: "Invalid rating filter.",
        });
      }

      const where = {
        ...(rating !== "ALL" ? { rating: Number(rating) } : {}),
        ...(search
          ? {
              OR: [
                {
                  comment: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  user: {
                    is: {
                      OR: [
                        {
                          name: {
                            contains: search,
                            mode: "insensitive",
                          },
                        },
                        {
                          email: {
                            contains: search,
                            mode: "insensitive",
                          },
                        },
                      ],
                    },
                  },
                },
                {
                  service: {
                    is: {
                      OR: [
                        {
                          title: {
                            contains: search,
                            mode: "insensitive",
                          },
                        },
                        {
                          provider: {
                            is: {
                              OR: [
                                {
                                  name: {
                                    contains: search,
                                    mode: "insensitive",
                                  },
                                },
                                {
                                  email: {
                                    contains: search,
                                    mode: "insensitive",
                                  },
                                },
                              ],
                            },
                          },
                        },
                      ],
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [
        reviews,
        totalFilteredReviews,
        totalReviews,
        ratingAverage,
        ratingGroups,
      ] = await prisma.$transaction([
        prisma.review.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            service: {
              include: {
                provider: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
                category: {
                  select: { name: true },
                },
              },
            },
          },
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
          skip: (page - 1) * limit,
          take: limit,
        }),

        prisma.review.count({ where }),

        prisma.review.count(),

        prisma.review.aggregate({
          _avg: { rating: true },
        }),

        prisma.review.groupBy({
          by: ["rating"],
          _count: { _all: true },
        }),
      ]);

      const ratingCounts = [5, 4, 3, 2, 1].map((value) => {
        const group = ratingGroups.find(
          (item) => item.rating === value
        );

        return {
          rating: value,
          count: group?._count._all ?? 0,
        };
      });

      return res.json({
        success: true,
        totalReviews,
        totalFilteredReviews,
        currentPage: page,
        totalPages: Math.max(
          1,
          Math.ceil(totalFilteredReviews / limit)
        ),
        limit,
        averageRating: Number(
          (ratingAverage._avg.rating ?? 0).toFixed(1)
        ),
        ratingCounts,
        reviews,
      });
    } catch (error) {
      console.error("Admin reviews error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch reviews.",
      });
    }
  }
);


export default router;
