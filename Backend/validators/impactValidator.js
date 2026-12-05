import { body } from "express-validator";

export const createImpactReportValidator = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Report title is required")
    .isLength({ min: 3, max: 150 })
    .withMessage("Title must be between 3 and 150 characters"),

  body("summary").trim().notEmpty().withMessage("Impact summary is required"),

  body("funds_utilized")
    .notEmpty()
    .withMessage("Funds utilized amount is required")
    .isFloat({ min: 0 })
    .withMessage("Funds utilized must be a positive number"),

  body("project_id")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("Valid project_id is required"),
];
