import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const ImpactReport = sequelize.define(
  "ImpactReport",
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
    project_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    summary: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    funds_utilized: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    report_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
    },
  },
  {
    tableName: "impact_reports",
    timestamps: true,
    underscored: true,
    indexes: [{ fields: ["charity_id"] }, { fields: ["project_id"] }],
  }
);

export default ImpactReport;
