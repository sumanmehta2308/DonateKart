import { Router } from "express";
import {
  getAllCharities,
  approveCharity,
  rejectCharity,
  getPendingAdmins,
  approveAdmin,
  rejectAdmin,
  getPlatformStats,
  getAllUsers,
  toggleUserStatus,
  getAllDonations,
  getAllProjects,
  triggerDonorReminders,
} from "../controllers/adminController.js";
import { rejectCharityValidator } from "../validators/charityValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";

const router = Router();

// All routes in this file require ADMIN role
router.use(protect, authorizeRoles("ADMIN"));

router.get("/charities", getAllCharities);
router.patch("/charities/:id/approve", approveCharity);
router.patch(
  "/charities/:id/reject",
  rejectCharityValidator,
  validateRequest,
  rejectCharity
);
router.get("/admins/pending", getPendingAdmins);
router.patch("/admins/:id/approve", approveAdmin);
router.patch("/admins/:id/reject", rejectAdmin);
router.get("/stats", getPlatformStats);
router.get("/users", getAllUsers);
router.patch("/users/:id/toggle-status", toggleUserStatus);
router.get("/donations", getAllDonations);
router.get("/projects", getAllProjects);
router.post("/trigger-reminders", triggerDonorReminders);
export default router;
