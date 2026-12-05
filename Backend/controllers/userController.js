import { User, Donation, Charity, Project } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: [
        "id",
        "name",
        "email",
        "phone",
        "address",
        "role",
        "admin_status",
        "is_verified",
        "email_reminders_enabled",
        "last_login_at",
        "created_at",
      ],
    });

    if (!user) {
      return next(new ApiError(404, "User not found"));
    }

    res
      .status(200)
      .json(new ApiResponse(200, "User profile fetched successfully", user));
  } catch (error) {
    next(error);
  }
};
export const updateUserProfile = async (req, res, next) => {
  try {
    const { name, phone, address, email_reminders_enabled } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return next(new ApiError(404, "User not found"));
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = address;
    if (email_reminders_enabled !== undefined) {
      user.email_reminders_enabled = Boolean(email_reminders_enabled);
    }

    await user.save();

    res.status(200).json(
      new ApiResponse(200, "Profile updated successfully", {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        email_reminders_enabled: user.email_reminders_enabled,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const getUserDonationHistory = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const offset = (currentPage - 1) * pageLimit;

    const whereClause = { user_id: req.user.id };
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
        {
          model: Charity,
          attributes: ["id", "organization_name", "logo_url", "category"],
        },
        {
          model: Project,
          attributes: ["id", "title", "image_url"],
          required: false,
        },
      ],
      limit: pageLimit,
      offset,
      order: [["created_at", "DESC"]],
    });

    const totalDonated =
      (await Donation.sum("amount", {
        where: { user_id: req.user.id, payment_status: "SUCCESS" },
      })) || 0;

    res.status(200).json(
      new ApiResponse(200, "Donation history fetched successfully", {
        total_donated_amount: Number(totalDonated),
        total: count,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(count / pageLimit),
        donations: rows,
      })
    );
  } catch (error) {
    next(error);
  }
};
