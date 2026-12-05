import { Router } from "express";
import {
  createProject,
  getMyProjects,
  updateProject,
  deleteProject,
  getPublicProjects,
  getProjectById,
} from "../controllers/projectController.js";
import {
  createProjectValidator,
  updateProjectValidator,
} from "../validators/projectValidator.js";
import { validateRequest } from "../middlewares/validateMiddleware.js";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";
const router = Router();
router.get("/", getPublicProjects);
router.post(
  "/",
  protect,
  authorizeRoles("CHARITY"),
  upload.single("image"),
  createProjectValidator,
  validateRequest,
  createProject
);

router.get("/my-projects", protect, authorizeRoles("CHARITY"), getMyProjects);

router.put(
  "/:id",
  protect,
  authorizeRoles("CHARITY"),
  upload.single("image"),
  updateProjectValidator,
  validateRequest,
  updateProject
);
router.delete("/:id", protect, authorizeRoles("CHARITY"), deleteProject);
router.get("/:id", getProjectById);
export default router;
