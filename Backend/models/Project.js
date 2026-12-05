import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Project = sequelize.define(
  "Project",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    charity_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    goal_amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    raised_amount: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.0,
      allowNull: false,
    },
    deadline: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    image_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    image_public_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("ACTIVE", "COMPLETED", "CLOSED"),
      defaultValue: "ACTIVE",
      allowNull: false,
    },
  },
  {
    tableName: "projects",
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ["charity_id"] },
      { fields: ["status"] },
      { fields: ["deadline"] },
    ],
  }
);

export default Project;
