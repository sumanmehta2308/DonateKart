import crypto from "crypto";
import razorpayInstance from "../config/razorpay.js";
import { sequelize, User,Charity, Project, Donation } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { streamDonationReceiptPDF } from "../services/receiptService.js";
import {sendDonationConfirmationEmail} from "../services/emailService.js";
// Helper to generate unique receipt number
const generateReceiptNumber = (donationId) => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `RCPT-${datePart}-${String(donationId).padStart(6, "0")}`;
};
export const createDonationOrder = async (req, res, next) => {
  try {
    const {
      charity_id,
      project_id = null,
      amount,
      is_anonymous = false,
    } = req.body;

    // Verify charity exists and is APPROVED
    const charity = await Charity.findOne({
      where: { id: charity_id, status: "APPROVED" },
    });

    if (!charity) {
      return next(new ApiError(404, "Approved charity not found"));
    }

    // If project_id is provided, verify it belongs to this charity and is ACTIVE
    if (project_id) {
      const project = await Project.findOne({
        where: { id: project_id, charity_id: charity.id },
      });

      if (!project) {
        return next(new ApiError(404, "Project not found for this charity"));
      }

      if (project.status !== "ACTIVE") {
        return next(
          new ApiError(400, "This project is no longer accepting donations")
        );
      }
    }

    // Create order on Razorpay (amount in paise)
    const amountInPaise = Math.round(Number(amount) * 100);
    const razorpayOrder = await razorpayInstance.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `don_${Date.now()}_${req.user.id}`,
      notes: {
        user_id: String(req.user.id),
        charity_id: String(charity.id),
        project_id: project_id ? String(project_id) : "DIRECT",
      },
    });

    // Save PENDING donation record in MySQL
    const donation = await Donation.create({
      user_id: req.user.id,
      charity_id: charity.id,
      project_id: project_id || null,
      amount: Number(amount),
      currency: "INR",
      is_anonymous: Boolean(is_anonymous),
      payment_gateway: "RAZORPAY",
      razorpay_order_id: razorpayOrder.id,
      payment_status: "PENDING",
    });

    res.status(201).json(
      new ApiResponse(201, "Donation order created successfully", {
        donation_id: donation.id,
        order_id: razorpayOrder.id,
        amount: razorpayOrder.amount, // in paise for Razorpay Checkout
        currency: razorpayOrder.currency,
        razorpay_key_id: process.env.RAZORPAY_KEY_ID,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const verifyDonationPayment = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    // Step 1: Verify HMAC-SHA256 signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      await transaction.rollback();
      return next(new ApiError(400, "Invalid payment signature"));
    }

    // Step 2: Lock donation row inside transaction (prevents duplicate processing)
    const donation = await Donation.findOne({
      where: { razorpay_order_id, user_id: req.user.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!donation) {
      await transaction.rollback();
      return next(new ApiError(404, "Donation order not found"));
    }

    // Idempotency check: if already SUCCESS, return safely without double-counting
    if (donation.payment_status === "SUCCESS") {
      await transaction.commit();
      return res
        .status(200)
        .json(new ApiResponse(200, "Payment already verified", donation));
    }

    // Step 3: Update donation to SUCCESS
    donation.razorpay_payment_id = razorpay_payment_id;
    donation.payment_status = "SUCCESS";
    donation.receipt_number = generateReceiptNumber(donation.id);
    await donation.save({ transaction });

    // Step 4: If project donation, increment raised_amount safely
    if (donation.project_id) {
      const project = await Project.findByPk(donation.project_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (project) {
        const updatedRaised =
          Number(project.raised_amount) + Number(donation.amount);
        project.raised_amount = updatedRaised;

        if (updatedRaised >= Number(project.goal_amount)) {
          project.status = "COMPLETED";
        }

        await project.save({ transaction });
      }
    }

    await transaction.commit();
     const charityInfo = await Charity.findByPk(donation.charity_id, {
       attributes: ["organization_name"],
     });
     const projectInfo = donation.project_id
       ? await Project.findByPk(donation.project_id, { attributes: ["title"] })
       : null;

     await sendDonationConfirmationEmail({
       userId: req.user.id,
       email: req.user.email,
       donorName: req.user.name,
       charityName: charityInfo?.organization_name || "Charity",
       projectTitle: projectInfo?.title || null,
       amount: donation.amount,
       receiptNumber: donation.receipt_number,
     });
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Payment verified and donation recorded successfully",
          donation
        )
      );
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};
export const markPaymentFailed = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      failure_reason = "Payment failed or cancelled by user",
    } = req.body;

    const donation = await Donation.findOne({
      where: { razorpay_order_id, user_id: req.user.id },
    });

    if (!donation) {
      return next(new ApiError(404, "Donation order not found"));
    }

    if (donation.payment_status !== "PENDING") {
      return next(
        new ApiError(
          400,
          `Cannot mark donation as FAILED because status is ${donation.payment_status}`
        )
      );
    }

    donation.payment_status = "FAILED";
    donation.failure_reason = failure_reason;
    await donation.save();

    res
      .status(200)
      .json(new ApiResponse(200, "Donation marked as FAILED", donation));
  } catch (error) {
    next(error);
  }
};
export const refundDonation = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;

    const donation = await Donation.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!donation) {
      await transaction.rollback();
      return next(new ApiError(404, "Donation not found"));
    }

    if (
      donation.payment_status !== "SUCCESS" ||
      !donation.razorpay_payment_id
    ) {
      await transaction.rollback();
      return next(
        new ApiError(400, "Only successful payments can be refunded")
      );
    }

    // Call Razorpay Refund API
    const refund = await razorpayInstance.payments.refund(
      donation.razorpay_payment_id,
      {
        amount: Math.round(Number(donation.amount) * 100),
      }
    );

    donation.payment_status = "REFUNDED";
    donation.razorpay_refund_id = refund.id;
    await donation.save({ transaction });

    // Deduct refunded amount from project if applicable
    if (donation.project_id) {
      const project = await Project.findByPk(donation.project_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (project) {
        const updatedRaised = Math.max(
          Number(project.raised_amount) - Number(donation.amount),
          0
        );
        project.raised_amount = updatedRaised;

        if (
          project.status === "COMPLETED" &&
          updatedRaised < Number(project.goal_amount)
        ) {
          project.status = "ACTIVE";
        }

        await project.save({ transaction });
      }
    }

    await transaction.commit();

    res
      .status(200)
      .json(new ApiResponse(200, "Donation refunded successfully", donation));
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};
export const downloadDonationReceipt = async (req, res, next) => {
  try {
    const { id } = req.params;

    const donation = await Donation.findByPk(id, {
      include: [
        { model: User, attributes: ["id", "name", "email"] },
        {
          model: Charity,
          attributes: ["id", "organization_name", "registration_number"],
        },
        { model: Project, attributes: ["id", "title"], required: false },
      ],
    });

    if (!donation) {
      return next(new ApiError(404, "Donation not found"));
    }

    const isOwner = donation.user_id === req.user.id;
    const isApprovedAdmin =
      req.user.role === "ADMIN" && req.user.admin_status === "APPROVED";

    if (!isOwner && !isApprovedAdmin) {
      return next(
        new ApiError(403, "You are not authorized to download this receipt")
      );
    }

    if (donation.payment_status !== "SUCCESS") {
      return next(
        new ApiError(400, "Receipt is only available for successful donations")
      );
    }

    streamDonationReceiptPDF(res, donation);
  } catch (error) {
    next(error);
  }
};