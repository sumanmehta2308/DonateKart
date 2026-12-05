import { Router } from "express";
import {
  getUserProfile,
  updateUserProfile,
  getUserDonationHistory,
} from "../controllers/userController.js";
import { updateProfileValidator } from "../validators/userValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/profile", getUserProfile);
router.put(
  "/profile",
  updateProfileValidator,
  validateRequest,
  updateUserProfile
);
router.get("/donations", getUserDonationHistory);
export default router;
