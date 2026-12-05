import { Router } from "express";
import {
  register,
  verifyEmail,
  resendVerificationEmail,
  login,
  refreshAccessToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
} from "../controllers/authController.js";
import {
  registerValidator,
  loginValidator,
  verifyEmailValidator,
  emailOnlyValidator,
  resetPasswordValidator,
  changePasswordValidator,
} from "../validators/authValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/register", registerValidator, validateRequest, register);
router.get("/verify-email", verifyEmailValidator, validateRequest, verifyEmail);
router.post(
  "/resend-verification",
  emailOnlyValidator,
  validateRequest,
  resendVerificationEmail
);
router.post("/login", loginValidator, validateRequest, login);
router.post("/refresh-token", refreshAccessToken);
router.post("/logout", logout);
router.post(
  "/forgot-password",
  emailOnlyValidator,
  validateRequest,
  forgotPassword
);
router.post(
  "/reset-password",
  resetPasswordValidator,
  validateRequest,
  resetPassword
);
router.put(
  "/change-password",
  protect,
  changePasswordValidator,
  validateRequest,
  changePassword
);
router.get("/me", protect, getMe);

export default router;
