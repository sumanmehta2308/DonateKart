import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Charity = sequelize.define(
  "Charity",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true, // One user account manages one charity
    },
    organization_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    mission: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    website: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    registration_number: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    logo_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    logo_public_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    document_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    document_public_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED"),
      defaultValue: "PENDING",
      allowNull: false,
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "charities",
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ["status"] },
      { fields: ["category"] },
      { fields: ["location"] },
    ],
  }
);

export default Charity;
