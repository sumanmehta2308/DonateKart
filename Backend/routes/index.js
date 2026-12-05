import { Router } from "express";
import ApiResponse from "../utils/ApiResponse.js";
import authRoutes from "./authRoutes.js";
import charityRoutes from "./charityRoutes.js";
import projectRoutes from "./projectRoutes.js";
import donationRoutes from "./donationRoutes.js";
import adminRoutes from "./adminRoutes.js";
import userRoutes from "./userRoutes.js";
import impactRoutes from "./impactRoutes.js";
const router = Router();

router.get("/health", (req, res) => {
  res
    .status(200)
    .json(
      new ApiResponse(200, "Charity Donation Platform API is running", {
        status: "OK",
      })
    );
});

router.use("/auth", authRoutes);
router.use("/charities", charityRoutes);
router.use("/projects", projectRoutes);
router.use("/donations", donationRoutes);
router.use("/admin", adminRoutes);
router.use("/users", userRoutes);
router.use("/impact-reports", impactRoutes);
export default router;
