import { Router } from "express";
import {
  createImpactReport,
  getCharityImpactReports,
} from "../controllers/impactController.js";
import { createImpactReportValidator } from "../validators/impactValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";

const router = Router();

router.post(
  "/",
  protect,
  authorizeRoles("CHARITY"),
  createImpactReportValidator,
  validateRequest,
  createImpactReport
);

router.get("/charity/:charityId", getCharityImpactReports);

export default router;
