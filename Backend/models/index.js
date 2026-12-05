import sequelize from "../config/db.js";
import User from "./User.js";
import RefreshToken from "./RefreshToken.js";
import EmailVerification from "./EmailVerification.js";
import PasswordReset from "./PasswordReset.js";
import Charity from "./Charity.js";
import Project from "./Project.js";
import Donation from "./Donation.js";
import ImpactReport from "./ImpactReport.js";
import NotificationLog from "./NotificationLog.js";
// User <-> RefreshToken
User.hasMany(RefreshToken, { foreignKey: "user_id", onDelete: "CASCADE" });
RefreshToken.belongsTo(User, { foreignKey: "user_id" });

// User <-> EmailVerification
User.hasMany(EmailVerification, { foreignKey: "user_id", onDelete: "CASCADE" });
EmailVerification.belongsTo(User, { foreignKey: "user_id" });

// User <-> PasswordReset
User.hasMany(PasswordReset, { foreignKey: "user_id", onDelete: "CASCADE" });
PasswordReset.belongsTo(User, { foreignKey: "user_id" });

// User <-> Charity
User.hasOne(Charity, { foreignKey: "user_id", onDelete: "CASCADE" });
Charity.belongsTo(User, { foreignKey: "user_id" });

// Charity <-> Project
Charity.hasMany(Project, { foreignKey: "charity_id", onDelete: "CASCADE" });
Project.belongsTo(Charity, { foreignKey: "charity_id" });

// User <-> Donation
User.hasMany(Donation, { foreignKey: "user_id", onDelete: "RESTRICT" });
Donation.belongsTo(User, { foreignKey: "user_id" });

// Charity <-> Donation
Charity.hasMany(Donation, { foreignKey: "charity_id", onDelete: "RESTRICT" });
Donation.belongsTo(Charity, { foreignKey: "charity_id" });

// Project <-> Donation
Project.hasMany(Donation, { foreignKey: "project_id", onDelete: "SET NULL" });
Donation.belongsTo(Project, { foreignKey: "project_id" });
// Charity <-> ImpactReport
Charity.hasMany(ImpactReport, { foreignKey: 'charity_id', onDelete: 'CASCADE' });
ImpactReport.belongsTo(Charity, { foreignKey: 'charity_id' });

// Project <-> ImpactReport
Project.hasMany(ImpactReport, { foreignKey: 'project_id', onDelete: 'SET NULL' });
ImpactReport.belongsTo(Project, { foreignKey: 'project_id' });

// User <-> NotificationLog
User.hasMany(NotificationLog, { foreignKey: 'user_id', onDelete: 'SET NULL' });
NotificationLog.belongsTo(User, { foreignKey: 'user_id' });
export {
  sequelize,
  User,
  RefreshToken,
  EmailVerification,
  PasswordReset,
  Charity,
  Project,
  Donation,
  ImpactReport,
  NotificationLog,
};
