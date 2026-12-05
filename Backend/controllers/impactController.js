import {
  Charity,
  Project,
  Donation,
  User,
  ImpactReport,
} from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { sendImpactReportEmail } from "../services/emailService.js";

// 1. CREATE IMPACT REPORT & NOTIFY UNIQUE DONORS (Role: CHARITY)
export const createImpactReport = async (req, res, next) => {
  try {
    const charity = await Charity.findOne({ where: { user_id: req.user.id } });
    if (!charity || charity.status !== "APPROVED") {
      return next(
        new ApiError(403, "Only approved charities can publish impact reports")
      );
    }

    const {
      title,
      summary,
      funds_utilized,
      project_id = null,
      report_date,
    } = req.body;

    if (project_id) {
      const project = await Project.findOne({
        where: { id: project_id, charity_id: charity.id },
      });
      if (!project) {
        return next(new ApiError(404, "Project not found for this charity"));
      }
    }

    const report = await ImpactReport.create({
      charity_id: charity.id,
      project_id: project_id || null,
      title,
      summary,
      funds_utilized,
      report_date: report_date || new Date(),
    });

    // Find unique donors who made a SUCCESS donation to this charity (or specific project)
    const donationWhere = { charity_id: charity.id, payment_status: "SUCCESS" };
    if (project_id) donationWhere.project_id = project_id;

    const donations = await Donation.findAll({
      where: donationWhere,
      include: [{ model: User, attributes: ["id", "name", "email"] }],
      attributes: ["user_id"],
    });

    // Deduplicate donors by user_id
    const uniqueDonorsMap = new Map();
    for (const d of donations) {
      if (d.User && !uniqueDonorsMap.has(d.User.id)) {
        uniqueDonorsMap.set(d.User.id, d.User);
      }
    }

    // Send impact update emails to unique donors
    for (const donor of uniqueDonorsMap.values()) {
      await sendImpactReportEmail({
        userId: donor.id,
        email: donor.email,
        donorName: donor.name,
        charityName: charity.organization_name,
        reportTitle: report.title,
        summary: report.summary,
        fundsUtilized: report.funds_utilized,
      });
    }

    res.status(201).json(
      new ApiResponse(201, "Impact report published and donors notified", {
        report,
        donors_notified: uniqueDonorsMap.size,
      })
    );
  } catch (error) {
    next(error);
  }
};

// 2. PUBLIC: GET IMPACT REPORTS FOR A CHARITY
export const getCharityImpactReports = async (req, res, next) => {
  try {
    const { charityId } = req.params;

    const charity = await Charity.findOne({
      where: { id: charityId, status: "APPROVED" },
    });

    if (!charity) {
      return next(new ApiError(404, "Approved charity not found"));
    }

    const reports = await ImpactReport.findAll({
      where: { charity_id: charity.id },
      include: [
        { model: Project, attributes: ["id", "title"], required: false },
      ],
      order: [["report_date", "DESC"]],
    });

    res
      .status(200)
      .json(
        new ApiResponse(200, "Impact reports fetched successfully", reports)
      );
  } catch (error) {
    next(error);
  }
};
