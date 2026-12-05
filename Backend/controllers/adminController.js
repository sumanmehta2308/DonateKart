import { Charity, User } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { sendCharityStatusEmail } from "../services/emailService.js";
import {Donation,RefreshToken,Project } from "../models/index.js";
import {runDonorRemindersJob} from "../services/cronService.js"
export const getAllCharities = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const whereClause = {};

    if (
      status &&
      ["PENDING", "APPROVED", "REJECTED"].includes(status.toUpperCase())
    ) {
      whereClause.status = status.toUpperCase();
    }

    const offset = (Number(page) - 1) * Number(limit);

    const { count, rows } = await Charity.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ["id", "name", "email", "is_verified", "is_active"],
        },
      ],
      limit: Number(limit),
      offset,
      order: [["created_at", "DESC"]],
    });

    res.status(200).json(
      new ApiResponse(200, "Charities fetched successfully", {
        total: count,
        page: Number(page),
        totalPages: Math.ceil(count / Number(limit)),
        charities: rows,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const approveCharity = async (req, res, next) => {
  try {
    const { id } = req.params;

    const charity = await Charity.findByPk(id, {
      include: [{ model: User, attributes: ["email", "name"] }],
    });

    if (!charity) {
      return next(new ApiError(404, "Charity not found"));
    }

    if (charity.status === "APPROVED") {
      return next(new ApiError(400, "Charity is already approved"));
    }

    charity.status = "APPROVED";
    charity.rejection_reason = null;
    await charity.save();

    await sendCharityStatusEmail(
      charity.User.email,
      charity.organization_name,
      "APPROVED"
    );

    res
      .status(200)
      .json(new ApiResponse(200, "Charity approved successfully", charity));
  } catch (error) {
    next(error);
  }
};
export const rejectCharity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;

    const charity = await Charity.findByPk(id, {
      include: [{ model: User, attributes: ["email", "name"] }],
    });

    if (!charity) {
      return next(new ApiError(404, "Charity not found"));
    }

    charity.status = "REJECTED";
    charity.rejection_reason = rejection_reason;
    await charity.save();

    await sendCharityStatusEmail(
      charity.User.email,
      charity.organization_name,
      "REJECTED",
      rejection_reason
    );

    res
      .status(200)
      .json(new ApiResponse(200, "Charity rejected successfully", charity));
  } catch (error) {
    next(error);
  }
};
export const getPendingAdmins = async (req, res, next) => {
  try {
    const pendingAdmins = await User.findAll({
      where: { role: "ADMIN", admin_status: "PENDING" },
      attributes: [
        "id",
        "name",
        "email",
        "is_verified",
        "admin_status",
        "created_at",
      ],
      order: [["created_at", "DESC"]],
    });

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Pending admin requests fetched successfully",
          pendingAdmins
        )
      );
  } catch (error) {
    next(error);
  }
};
export const approveAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ where: { id, role: "ADMIN" } });
    if (!user) {
      return next(new ApiError(404, "Admin request not found"));
    }

    if (user.admin_status === "APPROVED") {
      return next(new ApiError(400, "Admin is already approved"));
    }

    user.admin_status = "APPROVED";
    await user.save();

    res.status(200).json(
      new ApiResponse(200, "Admin request approved successfully", {
        id: user.id,
        name: user.name,
        email: user.email,
        admin_status: user.admin_status,
      })
    );
  } catch (error) {
    next(error);
  }
};

export const rejectAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ where: { id, role: "ADMIN" } });
    if (!user) {
      return next(new ApiError(404, "Admin request not found"));
    }

    user.admin_status = "REJECTED";
    await user.save();

    res.status(200).json(
      new ApiResponse(200, "Admin request rejected successfully", {
        id: user.id,
        name: user.name,
        email: user.email,
        admin_status: user.admin_status,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const getPlatformStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalCharities,
      approvedCharities,
      pendingCharities,
      totalProjects,
      totalDonationsCount,
      totalRaisedAmount,
    ] = await Promise.all([
      User.count(),
      Charity.count(),
      Charity.count({ where: { status: "APPROVED" } }),
      Charity.count({ where: { status: "PENDING" } }),
      Project.count(),
      Donation.count({ where: { payment_status: "SUCCESS" } }),
      Donation.sum("amount", { where: { payment_status: "SUCCESS" } }),
    ]);

    res.status(200).json(
      new ApiResponse(200, "Platform statistics fetched successfully", {
        total_users: totalUsers,
        total_charities: totalCharities,
        approved_charities: approvedCharities,
        pending_charities: pendingCharities,
        total_projects: totalProjects,
        total_successful_donations: totalDonationsCount,
        total_amount_raised: Number(totalRaisedAmount || 0),
      })
    );
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const { role, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (currentPage - 1) * pageLimit;

    const whereClause = {};
    if (role && ["USER", "CHARITY", "ADMIN"].includes(role.toUpperCase())) {
      whereClause.role = role.toUpperCase();
    }

    const { count, rows } = await User.findAndCountAll({
      where: whereClause,
      attributes: [
        "id",
        "name",
        "email",
        "role",
        "admin_status",
        "is_verified",
        "is_active",
        "last_login_at",
        "created_at",
      ],
      limit: pageLimit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.status(200).json(
      new ApiResponse(200, "Users fetched successfully", {
        total: count,
        page: currentPage,
        totalPages: Math.ceil(count / pageLimit),
        users: rows,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (Number(id) === req.user.id) {
      return next(new ApiError(400, "You cannot block your own Admin account"));
    }

    const user = await User.findByPk(id);
    if (!user) {
      return next(new ApiError(404, "User not found"));
    }

    user.is_active = !user.is_active;
    await user.save();
    if (!user.is_active) {
      await RefreshToken.update(
        { is_revoked: true },
        { where: { user_id: user.id } }
      );
    }

    res.status(200).json(
      new ApiResponse(
        200,
        `User ${user.is_active ? "activated" : "blocked"} successfully`,
        {
          id: user.id,
          name: user.name,
          email: user.email,
          is_active: user.is_active,
        }
      )
    );
  } catch (error) {
    next(error);
  }
};

export const getAllDonations = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (currentPage - 1) * pageLimit;

    const whereClause = {};
    if (
      status &&
      ["PENDING", "SUCCESS", "FAILED", "REFUNDED"].includes(
        status.toUpperCase()
      )
    ) {
      whereClause.payment_status = status.toUpperCase();
    }

    const { count, rows } = await Donation.findAndCountAll({
      where: whereClause,
      include: [
        { model: User, attributes: ["id", "name", "email"] },
        { model: Charity, attributes: ["id", "organization_name"] },
        { model: Project, attributes: ["id", "title"], required: false },
      ],
      limit: pageLimit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.status(200).json(
      new ApiResponse(200, "Donations fetched successfully", {
        total: count,
        page: currentPage,
        totalPages: Math.ceil(count / pageLimit),
        donations: rows,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const getAllProjects = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (currentPage - 1) * pageLimit;

    const whereClause = {};
    if (
      status &&
      ["ACTIVE", "COMPLETED", "CLOSED"].includes(status.toUpperCase())
    ) {
      whereClause.status = status.toUpperCase();
    }

    const { count, rows } = await Project.findAndCountAll({
      where: whereClause,
      include: [
        { model: Charity, attributes: ["id", "organization_name", "status"] },
      ],
      limit: pageLimit,
      offset,
      order: [["created_at", "DESC"]],
    });

    res.status(200).json(
      new ApiResponse(200, "Projects fetched successfully", {
        total: count,
        page: currentPage,
        totalPages: Math.ceil(count / pageLimit),
        projects: rows,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const triggerDonorReminders = async (req, res, next) => {
  try {
    const result = await runDonorRemindersJob();
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Donor reminders job executed successfully",
          result
        )
      );
  } catch (error) {
    next(error);
  }
};