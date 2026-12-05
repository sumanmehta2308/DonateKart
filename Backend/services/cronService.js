import cron from "node-cron";
import { Op } from "sequelize";
import {
  User,
  Charity,
  Project,
  RefreshToken,
  EmailVerification,
  PasswordReset,
} from "../models/index.js";
import { sendDonorReminderEmail } from "./emailService.js";

export const runDonorRemindersJob = async () => {
  try {
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const urgentProjects = await Project.findAll({
      where: {
        status: "ACTIVE",
        deadline: {
          [Op.between]: [now, sevenDaysLater],
        },
      },
      include: [
        {
          model: Charity,
          where: { status: "APPROVED" },
          attributes: ["organization_name"],
        },
      ],
      limit: 5,
      order: [["deadline", "ASC"]],
    });

    if (urgentProjects.length === 0) {
      console.log(
        "[CRON] No urgent projects ending within 7 days. Skipping reminders."
      );
      return { projects_found: 0, donors_notified: 0 };
    }

    const optedInDonors = await User.findAll({
      where: {
        role: "USER",
        is_verified: true,
        is_active: true,
        email_reminders_enabled: true,
      },
      attributes: ["id", "name", "email"],
    });

    for (const donor of optedInDonors) {
      await sendDonorReminderEmail({
        userId: donor.id,
        email: donor.email,
        donorName: donor.name,
        projects: urgentProjects,
      });
    }

    console.log(
      `[CRON] Donor reminders sent to ${optedInDonors.length} donors for ${urgentProjects.length} projects.`
    );

    return {
      projects_found: urgentProjects.length,
      donors_notified: optedInDonors.length,
    };
  } catch (error) {
    console.error("[CRON] Error running donor reminders job:", error.message);
    throw error;
  }
};
export const runDailyMaintenanceJob = async () => {
  try {
    const now = new Date();

    const [closedCount] = await Project.update(
      { status: "CLOSED" },
      {
        where: {
          status: "ACTIVE",
          deadline: { [Op.lt]: now },
        },
      }
    );

    await RefreshToken.destroy({
      where: {
        [Op.or]: [{ expires_at: { [Op.lt]: now } }, { is_revoked: true }],
      },
    });

    await EmailVerification.destroy({
      where: { expires_at: { [Op.lt]: now } },
    });

    await PasswordReset.destroy({
      where: {
        [Op.or]: [{ expires_at: { [Op.lt]: now } }, { is_used: true }],
      },
    });

    console.log(
      `[CRON] Daily maintenance done. Closed ${closedCount} expired projects.`
    );
  } catch (error) {
    console.error("[CRON] Error running daily maintenance job:", error.message);
  }
};

export const startCronJobs = () => {
  // Prevent duplicate cron runs in PM2 cluster mode
  if (process.env.NODE_APP_INSTANCE && process.env.NODE_APP_INSTANCE !== "0") {
    return;
  }
  // Every Sunday at 10:00 AM IST
  cron.schedule(
    "0 10 * * 0",
    () => {
      runDonorRemindersJob();
    },
    { timezone: "Asia/Kolkata" }
  );

  // Every day at 12:00 AM (Midnight) IST
  cron.schedule(
    "0 0 * * *",
    () => {
      runDailyMaintenanceJob();
    },
    { timezone: "Asia/Kolkata" }
  );

  console.log("Scheduled cron jobs initialized.");
};
