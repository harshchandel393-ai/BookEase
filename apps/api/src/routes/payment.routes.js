
import express from "express";
import crypto from "crypto";

import { prisma } from "../prisma.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

const router = express.Router();

function mockPaymentsEnabled() {
  return process.env.NODE_ENV !== "production";
}

// CREATE MOCK PAYMENT ORDER
router.post(
  "/create-order",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      if (!mockPaymentsEnabled()) {
        return res.status(503).json({
          success: false,
          message: "Mock payments are disabled in production.",
        });
      }

      const { bookingId } = req.body;
      const customerId = req.user.userId;

      if (!bookingId || typeof bookingId !== "string") {
        return res.status(400).json({
          success: false,
          message: "Valid booking ID is required.",
        });
      }

      const booking = await prisma.booking.findFirst({
        where: {
          id: bookingId,
          customerId,
        },
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      if (booking.status !== "AWAITING_PAYMENT") {
        return res.status(400).json({
          success: false,
          message: "This booking is not awaiting payment.",
        });
      }

      const existingPayment = await prisma.payment.findUnique({
        where: { bookingId },
      });

      if (existingPayment?.status === "SUCCESS") {
        return res.status(409).json({
          success: false,
          message: "This booking has already been paid.",
        });
      }

      const paymentActivityDate =
        existingPayment?.updatedAt || booking.createdAt;

      const expiryTime = new Date(
        Date.now() - 20 * 60 * 1000
      );

      if (paymentActivityDate < expiryTime) {
        await prisma.booking.updateMany({
          where: {
            id: bookingId,
            customerId,
            status: "AWAITING_PAYMENT",
          },
          data: {
            status: "CANCELLED",
          },
        });

        return res.status(410).json({
          success: false,
          message:
            "This booking has expired. Please select the service and time again.",
        });
      }

      const amountInPaise = Math.round(
        booking.totalPrice * 100
      );

      if (
        !Number.isSafeInteger(amountInPaise) ||
        amountInPaise <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking amount.",
        });
      }

      const mockOrderId = `mock_order_${crypto.randomUUID()}`;

      await prisma.payment.upsert({
        where: { bookingId },
        create: {
          amount: booking.totalPrice,
          currency: "INR",
          status: "PENDING",
          razorpayOrderId: mockOrderId,
          userId: customerId,
          bookingId,
        },
        update: {
          amount: booking.totalPrice,
          currency: "INR",
          status: "PENDING",
          razorpayOrderId: mockOrderId,
          razorpayPaymentId: null,
          razorpaySignature: null,
        },
      });

      return res.status(201).json({
        success: true,
        mode: "MOCK",
        message: "Mock payment order created successfully.",
        order: {
          id: mockOrderId,
          amount: amountInPaise,
          currency: "INR",
        },
      });
    } catch (error) {
      console.error("Create mock payment order error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create payment order.",
      });
    }
  }
);

// VERIFY MOCK PAYMENT
router.post(
  "/verify",
  authenticateToken,
  authorizeRoles("CUSTOMER"),
  async (req, res) => {
    try {
      if (!mockPaymentsEnabled()) {
        return res.status(503).json({
          success: false,
          message: "Mock payments are disabled in production.",
        });
      }

      const { mockOrderId, paymentResult } = req.body;
      const customerId = req.user.userId;

      if (
        typeof mockOrderId !== "string" ||
        !["SUCCESS", "FAILED"].includes(paymentResult)
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid mock payment details are required.",
        });
      }

      const payment = await prisma.payment.findFirst({
        where: {
          razorpayOrderId: mockOrderId,
          userId: customerId,
        },
        include: {
          booking: {
            include: {
              service: {
                select: {
                  providerId: true,
                  title: true,
                },
              },
            },
          },
        },
      });

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: "Payment order not found.",
        });
      }

      if (payment.status === "SUCCESS") {
        if (paymentResult === "FAILED") {
          return res.status(409).json({
            success: false,
            message: "This payment was already successful.",
          });
        }

        return res.json({
          success: true,
          message: "Payment already verified.",
        });
      }

      if (payment.status !== "PENDING") {
        return res.status(400).json({
          success: false,
          message: "This payment cannot be verified.",
        });
      }

      if (paymentResult === "FAILED") {
        return res.status(402).json({
          success: false,
          paymentStatus: "FAILED",
          message:
            "Mock payment failed. Your booking has not been confirmed.",
        });
      }

      const mockPaymentId = `mock_payment_${crypto.randomUUID()}`;

      const transactionResult = await prisma.$transaction(
        async (tx) => {
          const updateResult = await tx.payment.updateMany({
            where: {
              id: payment.id,
              status: "PENDING",
            },
            data: {
              status: "SUCCESS",
              razorpayPaymentId: mockPaymentId,
              razorpaySignature: null,
            },
          });

          if (updateResult.count === 0) {
            const latestPayment = await tx.payment.findUnique({
              where: { id: payment.id },
            });

            if (
              latestPayment?.status === "SUCCESS" &&
              latestPayment.razorpayPaymentId === mockPaymentId
            ) {
              return { alreadyVerified: true };
            }

            throw new Error("PAYMENT_UPDATE_CONFLICT");
          }

          const bookingUpdate = await tx.booking.updateMany({
            where: {
              id: payment.bookingId,
              customerId,
              status: "AWAITING_PAYMENT",
            },
            data: {
              status: "PENDING",
            },
          });

          if (bookingUpdate.count === 0) {
            throw new Error("BOOKING_NOT_AWAITING_PAYMENT");
          }

          await tx.notification.create({
            data: {
              userId: payment.booking.service.providerId,
              title: "New Booking Received",
              message: `You have received a new booking for ${payment.booking.service.title} on ${payment.booking.bookingDate.toLocaleString("en-IN")}.`,
              type: "BOOKING_CREATED",
            },
          });

          return { alreadyVerified: false };
        }
      );

      return res.json({
        success: true,
        paymentStatus: "SUCCESS",
        message: transactionResult.alreadyVerified
          ? "Payment already verified."
          : "Mock payment successful and booking confirmed.",
      });
    } catch (error) {
      console.error("Mock payment verification error:", error);

      if (error.message === "BOOKING_NOT_AWAITING_PAYMENT") {
        return res.status(409).json({
          success: false,
          message:
            "This booking is no longer awaiting payment.",
        });
      }

      if (error.message === "PAYMENT_UPDATE_CONFLICT") {
        return res.status(409).json({
          success: false,
          message: "Payment verification conflict. Please try again.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to verify payment.",
      });
    }
  }
);

export default router;
