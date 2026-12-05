import { Charity, Project } from "../models/index.js";
import { Op } from "sequelize";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinaryService.js";
const formatProjectWithProgress = (project) => {
  const data = project.toJSON();
  const goal = Number(data.goal_amount);
  const raised = Number(data.raised_amount);
  const progressPercentage =
    goal > 0 ? Math.min(Math.round((raised / goal) * 100), 100) : 0;

  return {
    ...data,
    progress_percentage: progressPercentage,
    is_goal_reached: raised >= goal,
  };
};
export const createProject = async (req, res, next) => {
  try {
    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity) {
      return next(
        new ApiError(404, "Please register your charity profile first")
      );
    }

    if (charity.status !== "APPROVED") {
      return next(
        new ApiError(
          403,
          "Only approved charities can create fundraising projects"
        )
      );
    }

    const { title, description, goal_amount, deadline } = req.body;

    let imageData = { url: null, public_id: null };
    if (req.file) {
      imageData = await uploadToCloudinary(
        req.file.buffer,
        "donatekart/projects"
      );
    }

    const project = await Project.create({
      charity_id: charity.id,
      title,
      description,
      goal_amount,
      raised_amount: 0,
      deadline,
      image_url: imageData.url,
      image_public_id: imageData.public_id,
      status: "ACTIVE",
    });

    res
      .status(201)
      .json(
        new ApiResponse(
          201,
          "Project created successfully",
          formatProjectWithProgress(project)
        )
      );
  } catch (error) {
    next(error);
  }
};
export const getMyProjects = async (req, res, next) => {
  try {
    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity) {
      return next(new ApiError(404, "Charity profile not found"));
    }

    const projects = await Project.findAll({
      where: { charity_id: charity.id },
      order: [["created_at", "DESC"]],
    });

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Projects fetched successfully",
          projects.map(formatProjectWithProgress)
        )
      );
  } catch (error) {
    next(error);
  }
};
export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity) {
      return next(new ApiError(404, "Charity profile not found"));
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return next(new ApiError(404, "Project not found"));
    }

    if (project.charity_id !== charity.id) {
      return next(
        new ApiError(403, "You are not allowed to update this project")
      );
    }

    const { title, description, goal_amount, deadline, status } = req.body;

    if (title) project.title = title;
    if (description) project.description = description;
    if (goal_amount) project.goal_amount = goal_amount;
    if (deadline) project.deadline = deadline;
    if (status) project.status = status;

    if (req.file) {
      await deleteFromCloudinary(project.image_public_id);
      const newImage = await uploadToCloudinary(
        req.file.buffer,
        "donatekart/projects"
      );
      project.image_url = newImage.url;
      project.image_public_id = newImage.public_id;
    }

    await project.save();

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Project updated successfully",
          formatProjectWithProgress(project)
        )
      );
  } catch (error) {
    next(error);
  }
};
export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity) {
      return next(new ApiError(404, "Charity profile not found"));
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return next(new ApiError(404, "Project not found"));
    }

    if (project.charity_id !== charity.id) {
      return next(
        new ApiError(403, "You are not allowed to delete this project")
      );
    }

    if (Number(project.raised_amount) > 0) {
      return next(
        new ApiError(
          400,
          "Cannot delete a project that has already received donations. Please mark it as CLOSED instead."
        )
      );
    }

    await deleteFromCloudinary(project.image_public_id);
    await project.destroy();

    res.status(200).json(new ApiResponse(200, "Project deleted successfully"));
  } catch (error) {
    next(error);
  }
};
export const getPublicProjects = async (req, res, next) => {
  try {
    const {
      search = "",
      category,
      location,
      charity_id,
      status = "ACTIVE",
      sort = "newest",
      page = 1,
      limit = 10,
    } = req.query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (currentPage - 1) * pageLimit;

    const projectWhere = {};
    if (["ACTIVE", "COMPLETED"].includes(status.toUpperCase())) {
      projectWhere.status = status.toUpperCase();
    } else {
      projectWhere.status = "ACTIVE";
    }

    if (search.trim()) {
      projectWhere[Op.or] = [
        { title: { [Op.like]: `%${search.trim()}%` } },
        { description: { [Op.like]: `%${search.trim()}%` } },
      ];
    }

    if (charity_id) {
      projectWhere.charity_id = Number(charity_id);
    }

    const charityWhere = { status: "APPROVED" };
    if (category && category.trim()) {
      charityWhere.category = { [Op.like]: `%${category.trim()}%` };
    }
    if (location && location.trim()) {
      charityWhere.location = { [Op.like]: `%${location.trim()}%` };
    }

    const sortOptions = {
      newest: [["created_at", "DESC"]],
      ending_soon: [["deadline", "ASC"]],
      most_funded: [["raised_amount", "DESC"]],
      goal_asc: [["goal_amount", "ASC"]],
    };

    const order = sortOptions[sort] || sortOptions.newest;

    const { count, rows } = await Project.findAndCountAll({
      where: projectWhere,
      include: [
        {
          model: Charity,
          where: charityWhere,
          attributes: [
            "id",
            "organization_name",
            "category",
            "location",
            "logo_url",
          ],
        },
      ],
      limit: pageLimit,
      offset,
      order,
    });

    res.status(200).json(
      new ApiResponse(200, "Projects fetched successfully", {
        total: count,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(count / pageLimit),
        projects: rows.map(formatProjectWithProgress),
      })
    );
  } catch (error) {
    next(error);
  }
};
export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id, {
      include: [
        {
          model: Charity,
          where: { status: "APPROVED" },
          attributes: [
            "id",
            "organization_name",
            "mission",
            "category",
            "location",
            "logo_url",
          ],
        },
      ],
    });

    if (!project) {
      return next(new ApiError(404, "Project not found"));
    }
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Project details fetched successfully",
          formatProjectWithProgress(project)
        )
      );
  } catch (error) {
    next(error);
  }
};