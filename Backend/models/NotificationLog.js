import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const NotificationLog = sequelize.define(
  "NotificationLog",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    type: {
      type: DataTypes.ENUM(
        "EMAIL_VERIFICATION",
        "PASSWORD_RESET",
        "CHARITY_STATUS",
        "DONATION_CONFIRMATION",
        "IMPACT_UPDATE",
        "DONOR_REMINDER"
      ),
      allowNull: false,
    },
    email_sent_to: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("SENT", "FAILED"),
      allowNull: false,
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "notification_logs",
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["type"] },
      { fields: ["status"] },
    ],
  }
);

export default NotificationLog;
