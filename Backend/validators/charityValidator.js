import { body } from "express-validator";

export const registerCharityValidator = [
  body("organization_name")
    .trim()
    .notEmpty()
    .withMessage("Organization name is required")
    .isLength({ min: 2, max: 150 })
    .withMessage("Organization name must be between 2 and 150 characters"),

  body("mission")
    .trim()
    .notEmpty()
    .withMessage("Mission is required")
    .isLength({ max: 255 })
    .withMessage("Mission cannot exceed 255 characters"),

  body("description").trim().notEmpty().withMessage("Description is required"),

  body("category").trim().notEmpty().withMessage("Category is required"),

  body("location").trim().notEmpty().withMessage("Location is required"),

  body("registration_number")
    .trim()
    .notEmpty()
    .withMessage("Registration number is required"),

  body("website")
    .optional({ checkFalsy: true })
    .isURL()
    .withMessage("Please provide a valid website URL"),
];

export const updateCharityValidator = [
  body("organization_name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage("Organization name must be between 2 and 150 characters"),

  body("mission")
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage("Mission cannot exceed 255 characters"),

  body("website")
    .optional({ checkFalsy: true })
    .isURL()
    .withMessage("Please provide a valid website URL"),
];

export const rejectCharityValidator = [
  body("rejection_reason")
    .trim()
    .notEmpty()
    .withMessage("Rejection reason is required"),
];
