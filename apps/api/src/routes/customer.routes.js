
import express from "express";

import { prisma } from "../prisma.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// CUSTOMER DASHBOARD
router.get(
  "/dashboard",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;

      const [
        user,
        totalBookings,
        activeBookings,
        totalFavorites,
        recentBookings,
      ] = await Promise.all([
        prisma.user.findUnique({
          where: { id: customerId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        }),

        prisma.booking.count({
          where: {
            customerId,
            status: { not: "AWAITING_PAYMENT" },
          },
        }),

        prisma.booking.count({
          where: {
            customerId,
            status: {
              in: ["PENDING", "CONFIRMED"],
            },
          },
        }),

        prisma.favorite.count({
          where: { userId: customerId },
        }),

        prisma.booking.findMany({
          where: {
            customerId,
            status: { not: "AWAITING_PAYMENT" },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            service: {
              select: {
                title: true,
                price: true,
                provider: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        }),
      ]);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }

      return res.json({
        success: true,
        user,
        stats: {
          totalBookings,
          activeBookings,
          totalFavorites,
        },
        recentBookings,
      });
    } catch (error) {
      console.error("Customer dashboard error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load customer dashboard.",
      });
    }
  }
);

// GET ALL ACTIVE SERVICES FOR CUSTOMERS
router.get(
  "/services",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const { categoryId, search } = req.query;

      const services = await prisma.service.findMany({
        where: {
          isActive: true,
          ...(categoryId ? { categoryId: String(categoryId) } : {}),
          ...(search
            ? {
                OR: [
                  {
                    title: {
                      contains: String(search),
                      mode: "insensitive",
                    },
                  },
                  {
                    description: {
                      contains: String(search),
                      mode: "insensitive",
                    },
                  },
                ],
              }
            : {}),
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          provider: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json({
        success: true,
        total: services.length,
        services,
      });
    } catch (error) {
      console.error("Customer services error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load available services.",
      });
    }
  }
);

// GET ALL SERVICE CATEGORIES
router.get(
  "/categories",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const categories = await prisma.category.findMany({
        orderBy: {
          name: "asc",
        },
      });

      return res.json({
        success: true,
        categories,
      });
    } catch (error) {
      console.error("Customer categories error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load service categories.",
      });
    }
  }
);

// GET SINGLE SERVICE DETAILS
router.get(
  "/services/:id",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const { id } = req.params;

      const service = await prisma.service.findFirst({
        where: {
          id,
          isActive: true,
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
          provider: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: "Service not found or no longer available.",
        });
      }

      return res.json({
        success: true,
        service,
      });
    } catch (error) {
      console.error("Customer service details error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load service details.",
      });
    }
  }
);

// CREATE CUSTOMER BOOKING
router.post(
  "/bookings",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;
      const { serviceId, bookingDate, notes } = req.body;

      if (!serviceId || !bookingDate) {
        return res.status(400).json({
          success: false,
          message: "Service and booking date are required.",
        });
      }

      if (typeof notes !== "undefined" && typeof notes !== "string") {
        return res.status(400).json({
          success: false,
          message: "Booking notes must be text.",
        });
      }

      const appointmentDate = new Date(bookingDate);

      if (Number.isNaN(appointmentDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid booking date.",
        });
      }

      if (appointmentDate <= new Date()) {
        return res.status(400).json({
          success: false,
          message: "Booking date must be in the future.",
        });
      }

      const result = await prisma.$transaction(
        async (tx) => {
          const service = await tx.service.findFirst({
            where: {
              id: serviceId,
              isActive: true,
            },
          });

          if (!service) {
            return { notFound: true };
          }

          // Expire abandoned payment bookings after 20 minutes.
          // A recently created payment order gets its own 20-minute window.
          const paymentExpiry = new Date(
            Date.now() - 20 * 60 * 1000
          );

          const oldBookings = await tx.booking.findMany({
            where: {
              status: "AWAITING_PAYMENT",
              createdAt: {
                lt: paymentExpiry,
              },
              service: {
                providerId: service.providerId,
              },
            },
            select: {
              id: true,
              payment: {
                select: {
                  updatedAt: true,
                  status: true,
                },
              },
            },
          });

          const expiredBookingIds = oldBookings
            .filter((booking) => {
              if (!booking.payment) {
                return true;
              }

              return (
                booking.payment.status !== "SUCCESS" &&
                booking.payment.updatedAt < paymentExpiry
              );
            })
            .map((booking) => booking.id);

          if (expiredBookingIds.length > 0) {
            await tx.booking.updateMany({
              where: {
                id: {
                  in: expiredBookingIds,
                },
                status: "AWAITING_PAYMENT",
              },
              data: {
                status: "CANCELLED",
              },
            });
          }

          const newBookingEnd = new Date(
            appointmentDate.getTime() +
              service.duration * 60 * 1000
          );

          const existingBookings = await tx.booking.findMany({
            where: {
              status: {
                in: [
                  "AWAITING_PAYMENT",
                  "PENDING",
                  "CONFIRMED",
                ],
              },
              service: {
                providerId: service.providerId,
              },
            },
            include: {
              service: {
                select: {
                  duration: true,
                },
              },
            },
          });

          const hasConflict = existingBookings.some(
            (existingBooking) => {
              const existingStart = new Date(
                existingBooking.bookingDate
              );

              const existingEnd = new Date(
                existingStart.getTime() +
                  existingBooking.service.duration * 60 * 1000
              );

              return (
                appointmentDate < existingEnd &&
                newBookingEnd > existingStart
              );
            }
          );

          if (hasConflict) {
            return { conflict: true };
          }

          const booking = await tx.booking.create({
            data: {
              bookingDate: appointmentDate,
              totalPrice: service.price,
              notes: notes?.trim() || null,
              customerId,
              serviceId: service.id,
              status: "AWAITING_PAYMENT",
            },
            include: {
              service: {
                select: {
                  id: true,
                  title: true,
                  price: true,
                  duration: true,
                  provider: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          });

          return { booking };
        },
        {
          isolationLevel: "Serializable",
        }
      );

      if (result.notFound) {
        return res.status(404).json({
          success: false,
          message: "Service not found or no longer available.",
        });
      }

      if (result.conflict) {
        return res.status(409).json({
          success: false,
          message:
            "This provider already has a booking during the selected time slot. Please choose another time.",
        });
      }

      return res.status(201).json({
        success: true,
        message:
          "Booking created. Complete payment to confirm your request.",
        booking: result.booking,
      });
    } catch (error) {
      console.error("Create booking error:", error);

      if (
        error.code === "P2034" ||
        error.code === "40001"
      ) {
        return res.status(409).json({
          success: false,
          message:
            "This time slot was just booked. Please choose another time.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to create booking.",
      });
    }
  }
);

// GET ALL CUSTOMER BOOKINGS
router.get(
  "/bookings",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;

      const bookings = await prisma.booking.findMany({
        where: {
          customerId,
        },
        include: {
          service: {
            select: {
              id: true,
              title: true,
              price: true,
              duration: true,
              location: true,
              provider: {
                select: {
                  name: true,
                  email: true,
                },
              },
              reviews: {
                where: {
                  userId: customerId,
                },
                select: {
                  id: true,
                  rating: true,
                  comment: true,
                },
              },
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
      console.error("Customer bookings error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load your bookings.",
      });
    }
  }
);

// CANCEL CUSTOMER BOOKING
router.patch(
  "/bookings/:id/cancel",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;
      const bookingId = req.params.id;

      const booking = await prisma.booking.findFirst({
        where: {
          id: bookingId,
          customerId,
        },
        include: {
          service: {
            select: {
              id: true,
              title: true,
              providerId: true,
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

      if (booking.status !== "PENDING") {
        return res.status(400).json({
          success: false,
          message: "Only pending bookings can be cancelled.",
        });
      }

      const updatedBooking = await prisma.booking.update({
        where: {
          id: bookingId,
        },
        data: {
          status: "CANCELLED",
        },
        include: {
          service: {
            select: {
              title: true,
              provider: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      // NOTIFY PROVIDER ABOUT BOOKING CANCELLATION
      try {
        await prisma.notification.create({
          data: {
            userId: booking.service.providerId,
            title: "Booking Cancelled",
            message: `The customer has cancelled the booking for ${booking.service.title}.`,
            type: "BOOKING_CANCELLED",
          },
        });
      } catch (notificationError) {
        console.error(
          "Booking cancellation notification error:",
          notificationError
        );
      }

      return res.json({
        success: true,
        message: "Booking cancelled successfully.",
        booking: updatedBooking,
      });
    } catch (error) {
      console.error("Cancel booking error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to cancel booking.",
      });
    }
  }
);

// CREATE CUSTOMER SERVICE REVIEW
router.post(
  "/reviews",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;
      const { serviceId, rating, comment } = req.body;

      if (!serviceId || !rating) {
        return res.status(400).json({
          success: false,
          message: "Service and rating are required.",
        });
      }

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 1 and 5.",
        });
      }

      if (
        comment !== undefined &&
        comment !== null &&
        typeof comment !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid review comment.",
        });
      }

      if (typeof comment === "string" && comment.trim().length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Review cannot exceed 1000 characters.",
        });
      }

      const completedBooking = await prisma.booking.findFirst({
        where: {
          customerId,
          serviceId,
          status: "COMPLETED",
        },
      });

      if (!completedBooking) {
        return res.status(403).json({
          success: false,
          message:
            "You can review a service only after completing a booking.",
        });
      }

      const existingReview = await prisma.review.findFirst({
        where: {
          userId: customerId,
          serviceId,
        },
      });

      if (existingReview) {
        return res.status(409).json({
          success: false,
          message: "You have already reviewed this service.",
        });
      }

      const review = await prisma.review.create({
        data: {
          rating,
          comment: comment?.trim() || null,
          userId: customerId,
          serviceId,
        },
        include: {
          user: {
            select: {
              name: true,
            },
          },
          service: {
            select: {
              title: true,
            },
          },
        },
      });

      return res.status(201).json({
        success: true,
        message: "Review submitted successfully.",
        review,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          success: false,
          message: "You have already reviewed this service.",
        });
      }

      console.error("Create review error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to submit review.",
      });
    }
  }
);

// GET CUSTOMER PROFILE
router.get(
  "/profile",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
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
          message: "Customer not found.",
        });
      }

      return res.json({
        success: true,
        user,
      });
    } catch (error) {
      console.error("Customer profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load customer profile.",
      });
    }
  }
);

// UPDATE CUSTOMER PROFILE
router.put(
  "/profile",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const { name, phone } = req.body;

      if (typeof name !== "string" || !name.trim()) {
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
          message: "Please provide a valid phone number.",
        });
      }

      const updatedUser = await prisma.user.update({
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
        user: updatedUser,
      });
    } catch (error) {
      console.error("Update customer profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update customer profile.",
      });
    }
  }
);

// GET ALL CUSTOMER FAVORITES
router.get(
  "/favorites",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const favorites = await prisma.favorite.findMany({
        where: {
          userId: req.user.userId,
        },
        include: {
          service: {
            include: {
              category: true,
              provider: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json({
        success: true,
        total: favorites.length,
        favorites,
      });
    } catch (error) {
      console.error("Get favorites error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load favorites.",
      });
    }
  }
);

// ADD SERVICE TO FAVORITES
router.post(
  "/favorites",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;
      const { serviceId } = req.body;

      if (!serviceId) {
        return res.status(400).json({
          success: false,
          message: "Service ID is required.",
        });
      }

      const service = await prisma.service.findFirst({
        where: {
          id: serviceId,
          isActive: true,
        },
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: "Service not found or inactive.",
        });
      }

      const existingFavorite = await prisma.favorite.findUnique({
        where: {
          userId_serviceId: {
            userId: customerId,
            serviceId,
          },
        },
      });

      if (existingFavorite) {
        return res.status(409).json({
          success: false,
          message: "Service is already in your favorites.",
        });
      }

      const favorite = await prisma.favorite.create({
        data: {
          userId: customerId,
          serviceId,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Service added to favorites.",
        favorite,
      });
    } catch (error) {
      console.error("Add favorite error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to add service to favorites.",
      });
    }
  }
);

// REMOVE SERVICE FROM FAVORITES
router.delete(
  "/favorites/:serviceId",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      const customerId = req.user.userId;
      const { serviceId } = req.params;

      const result = await prisma.favorite.deleteMany({
        where: {
          userId: customerId,
          serviceId,
        },
      });

      if (result.count === 0) {
        return res.status(404).json({
          success: false,
          message: "Favorite service not found.",
        });
      }

      return res.json({
        success: true,
        message: "Service removed from favorites.",
      });
    } catch (error) {
      console.error("Remove favorite error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to remove service from favorites.",
      });
    }
  }
);

export default router;
