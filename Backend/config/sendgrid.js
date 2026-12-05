import sgMail from "@sendgrid/mail";
import dotenv from "dotenv";
dotenv.config();
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}
export default sgMail;
