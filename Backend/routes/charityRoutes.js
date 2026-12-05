import { Router } from "express";
import {
  registerCharity,
  getMyCharityProfile,
  updateCharityProfile,
  getApprovedCharities,
  getCharityById,
} from "../controllers/charityController.js";
import {
  registerCharityValidator,
  updateCharityValidator,
} from "../validators/charityValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";

const router = Router();

const charityUpload = upload.fields([
  { name: "logo", maxCount: 1 },
  { name: "document", maxCount: 1 },
]);

// Public Browse & Search
router.get("/", getApprovedCharities);

// Charity Owner Routes (placed BEFORE /:id)
router.post(
  "/register",
  protect,
  authorizeRoles("CHARITY"),
  charityUpload,
  registerCharityValidator,
  validateRequest,
  registerCharity
);

router.get(
  "/my-profile",
  protect,
  authorizeRoles("CHARITY"),
  getMyCharityProfile
);

router.put(
  "/profile",
  protect,
  authorizeRoles("CHARITY"),
  charityUpload,
  updateCharityValidator,
  validateRequest,
  updateCharityProfile
);
router.get("/:id", getCharityById);
export default router;
