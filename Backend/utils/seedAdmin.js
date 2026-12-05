import bcrypt from "bcryptjs";
import { User } from "../models/index.js";

export const seedAdmin = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || "Platform Admin";

    if (!adminEmail || !adminPassword) return;

    const existingAdmin = await User.findOne({ where: { email: adminEmail } });
    if (existingAdmin) return;

    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "ADMIN",
      admin_status: "APPROVED",
      is_verified: true,
      is_active: true,
    });
    console.log(`Initial Admin account created: ${adminEmail}`);
  } catch (error) {
    console.error("Error seeding Admin account:", error.message);
  }
};
