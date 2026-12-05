import { body } from "express-validator";

export const createOrderValidator = [
  body("charity_id")
    .notEmpty()
    .withMessage("Charity ID is required")
    .isInt({ min: 1 })
    .withMessage("Valid Charity ID is required"),

  body("project_id")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("Project ID must be a valid integer"),

  body("amount")
    .notEmpty()
    .withMessage("Donation amount is required")
    .isFloat({ min: 10, max: 1000000 })
    .withMessage("Donation amount must be between ₹10 and ₹10,00,000"),

  body("is_anonymous")
    .optional()
    .isBoolean()
    .withMessage("is_anonymous must be true or false"),
];

export const verifyPaymentValidator = [
  body("razorpay_order_id")
    .notEmpty()
    .withMessage("razorpay_order_id is required"),

  body("razorpay_payment_id")
    .notEmpty()
    .withMessage("razorpay_payment_id is required"),

  body("razorpay_signature")
    .notEmpty()
    .withMessage("razorpay_signature is required"),
];

export const paymentFailedValidator = [
  body("razorpay_order_id")
    .notEmpty()
    .withMessage("razorpay_order_id is required"),

  body("failure_reason")
    .optional()
    .isString()
    .withMessage("failure_reason must be a string"),
];
