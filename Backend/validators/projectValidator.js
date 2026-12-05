import { body } from "express-validator";

export const createProjectValidator = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Project title is required")
    .isLength({ min: 3, max: 150 })
    .withMessage("Title must be between 3 and 150 characters"),

  body("description")
    .trim()
    .notEmpty()
    .withMessage("Project description is required"),

  body("goal_amount")
    .notEmpty()
    .withMessage("Goal amount is required")
    .isFloat({ min: 100 })
    .withMessage("Goal amount must be at least 100"),

  body("deadline")
    .notEmpty()
    .withMessage("Deadline is required")
    .isISO8601()
    .withMessage("Deadline must be a valid date (YYYY-MM-DD)")
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error("Deadline must be a future date");
      }
      return true;
    }),
];

export const updateProjectValidator = [
  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage("Title must be between 3 and 150 characters"),

  body("goal_amount")
    .optional()
    .isFloat({ min: 100 })
    .withMessage("Goal amount must be at least 100"),

  body("deadline")
    .optional()
    .isISO8601()
    .withMessage("Deadline must be a valid date (YYYY-MM-DD)"),

  body("status")
    .optional()
    .isIn(["ACTIVE", "COMPLETED", "CLOSED"])
    .withMessage("Status must be ACTIVE, COMPLETED, or CLOSED"),
];
