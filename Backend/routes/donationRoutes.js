import { Router } from "express";
import {
  createDonationOrder,
  verifyDonationPayment,
  markPaymentFailed,
  refundDonation,
  downloadDonationReceipt,
} from "../controllers/donationController.js";
import {
  createOrderValidator,
  verifyPaymentValidator,
  paymentFailedValidator,
} from "../validators/donationValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";

const router = Router();

router.post(
  "/create-order",
  protect,
  createOrderValidator,
  validateRequest,
  createDonationOrder
);

router.post(
  "/verify-payment",
  protect,
  verifyPaymentValidator,
  validateRequest,
  verifyDonationPayment
);

router.post(
  "/payment-failed",
  protect,
  paymentFailedValidator,
  validateRequest,
  markPaymentFailed
);

router.post("/:id/refund", protect, authorizeRoles("ADMIN"), refundDonation);
router.get("/:id/receipt", protect, downloadDonationReceipt);
export default router;
