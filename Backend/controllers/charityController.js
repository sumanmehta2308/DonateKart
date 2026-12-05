import { Op } from "sequelize";
import { Charity, Project } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinaryService.js";
export const registerCharity = async (req, res, next) => {
  try {
    const existingCharity = await Charity.findOne({
      where: { user_id: req.user.id },
    });
    if (existingCharity) {
      return next(
        new ApiError(409, "You have already registered a charity profile")
      );
    }

    const {
      organization_name,
      mission,
      description,
      category,
      location,
      website,
      registration_number,
    } = req.body;

    const duplicateReg = await Charity.findOne({
      where: { registration_number },
    });
    if (duplicateReg) {
      return next(
        new ApiError(409, "This registration number is already in use")
      );
    }
    let logoData = { url: null, public_id: null };
    let docData = { url: null, public_id: null };
    if (req.files?.logo?.[0]) {
      logoData = await uploadToCloudinary(
        req.files.logo[0].buffer,
        "donatekart/logos"
      );
    }
    if (req.files?.document?.[0]) {
      docData = await uploadToCloudinary(
        req.files.document[0].buffer,
        "donatekart/documents"
      );
    }
    const charity = await Charity.create({
      user_id: req.user.id,
      organization_name,
      mission,
      description,
      category,
      location,
      website: website || null,
      registration_number,
      logo_url: logoData.url,
      logo_public_id: logoData.public_id,
      document_url: docData.url,
      document_public_id: docData.public_id,
      status: "PENDING",
    });

    res
      .status(201)
      .json(
        new ApiResponse(
          201,
          "Charity registered successfully. Waiting for Admin approval.",
          charity
        )
      );
  } catch (error) {
    next(error);
  }
};
export const getMyCharityProfile = async (req, res, next) => {
  try {
    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity) {
      return next(new ApiError(404, "Charity profile not found"));
    }

    res
      .status(200)
      .json(
        new ApiResponse(200, "Charity profile fetched successfully", charity)
      );
  } catch (error) {
    next(error);
  }
};
export const updateCharityProfile = async (req, res, next) => {
  try {
    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity) {
      return next(new ApiError(404, "Charity profile not found"));
    }

    const {
      organization_name,
      mission,
      description,
      category,
      location,
      website,
    } = req.body;

    if (organization_name) charity.organization_name = organization_name;
    if (mission) charity.mission = mission;
    if (description) charity.description = description;
    if (category) charity.category = category;
    if (location) charity.location = location;
    if (website !== undefined) charity.website = website;
    if (req.files?.logo?.[0]) {
      await deleteFromCloudinary(charity.logo_public_id);
      const newLogo = await uploadToCloudinary(
        req.files.logo[0].buffer,
        "donatekart/logos"
      );
      charity.logo_url = newLogo.url;
      charity.logo_public_id = newLogo.public_id;
    }
    if (req.files?.document?.[0]) {
      await deleteFromCloudinary(charity.document_public_id);
      const newDoc = await uploadToCloudinary(
        req.files.document[0].buffer,
        "donatekart/documents"
      );
      charity.document_url = newDoc.url;
      charity.document_public_id = newDoc.public_id;
    }
    if (charity.status === "REJECTED") {
      charity.status = "PENDING";
      charity.rejection_reason = null;
    }

    await charity.save();

    res
      .status(200)
      .json(
        new ApiResponse(200, "Charity profile updated successfully", charity)
      );
  } catch (error) {
    next(error);
  }
};
export const getApprovedCharities = async (req, res, next) => {
  try {
    const {
      search = "",
      category,
      location,
      sort = "newest",
      page = 1,
      limit = 10,
    } = req.query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (currentPage - 1) * pageLimit;

    const whereClause = { status: "APPROVED" };

    if (search.trim()) {
      whereClause[Op.or] = [
        { organization_name: { [Op.like]: `%${search.trim()}%` } },
        { mission: { [Op.like]: `%${search.trim()}%` } },
        { description: { [Op.like]: `%${search.trim()}%` } },
      ];
    }

    if (category && category.trim()) {
      whereClause.category = { [Op.like]: `%${category.trim()}%` };
    }

    if (location && location.trim()) {
      whereClause.location = { [Op.like]: `%${location.trim()}%` };
    }

    const sortOptions = {
      newest: [["created_at", "DESC"]],
      oldest: [["created_at", "ASC"]],
      name_asc: [["organization_name", "ASC"]],
      name_desc: [["organization_name", "DESC"]],
    };

    const order = sortOptions[sort] || sortOptions.newest;

    const { count, rows } = await Charity.findAndCountAll({
      where: whereClause,
      attributes: [
        "id",
        "organization_name",
        "mission",
        "description",
        "category",
        "location",
        "website",
        "logo_url",
        "created_at",
      ],
      limit: pageLimit,
      offset,
      order,
    });

    res.status(200).json(
      new ApiResponse(200, "Charities fetched successfully", {
        total: count,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(count / pageLimit),
        charities: rows,
      })
    );
  } catch (error) {
    next(error);
  }
};

export const getCharityById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const charity = await Charity.findOne({
      where: { id, status: "APPROVED" },
      attributes: [
        "id",
        "organization_name",
        "mission",
        "description",
        "category",
        "location",
        "website",
        "logo_url",
        "created_at",
      ],
      include: [
        {
          model: Project,
          where: { status: { [Op.in]: ["ACTIVE", "COMPLETED"] } },
          required: false,
          attributes: [
            "id",
            "title",
            "description",
            "goal_amount",
            "raised_amount",
            "deadline",
            "image_url",
            "status",
            "created_at",
          ],
        },
      ],
    });

    if (!charity) {
      return next(new ApiError(404, "Charity not found"));
    }

    const charityData = charity.toJSON();
    charityData.Projects = (charityData.Projects || []).map((project) => {
      const goal = Number(project.goal_amount);
      const raised = Number(project.raised_amount);
      return {
        ...project,
        progress_percentage:
          goal > 0 ? Math.min(Math.round((raised / goal) * 100), 100) : 0,
        is_goal_reached: raised >= goal,
      };
    });

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Charity details fetched successfully",
          charityData
        )
      );
  } catch (error) {
    next(error);
  }
};