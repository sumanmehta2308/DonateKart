import dotenv from "dotenv";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { sequelize } from "./models/index.js";
import { seedAdmin } from "./utils/seedAdmin.js";
import { startCronJobs } from "./services/cronService.js";

dotenv.config();
await sequelize.sync({ alter: true });
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  await sequelize.sync({ alter: false });
  console.log("Database tables synced successfully.");

  await seedAdmin();
  startCronJobs();

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
};

startServer();
