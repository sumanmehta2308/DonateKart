import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Donation = sequelize.define(
  "Donation",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    charity_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    project_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // Nullable: supports both Direct Charity & Project donations
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(10),
      defaultValue: "INR",
      allowNull: false,
    },
    is_anonymous: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    payment_gateway: {
      type: DataTypes.STRING(30),
      defaultValue: "RAZORPAY",
      allowNull: false,
    },
    razorpay_order_id: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    razorpay_payment_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    razorpay_refund_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    payment_status: {
      type: DataTypes.ENUM("PENDING", "SUCCESS", "FAILED", "REFUNDED"),
      defaultValue: "PENDING",
      allowNull: false,
    },
    receipt_number: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    failure_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "donations",
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["charity_id"] },
      { fields: ["project_id"] },
      { fields: ["payment_status"] },
    ],
  }
);

export default Donation;
