import sgMail from "../config/sendgrid.js";
import { NotificationLog } from "../models/index.js";
export const sendEmail = async ({
  to,
  subject,
  html,
  userId = null,
  type = "DONATION_CONFIRMATION",
}) => {
  try {
    if (!process.env.SENDGRID_API_KEY) {
      console.log("\n--- [DEV MODE EMAIL] ---");
      console.log(`To: ${to}`);
      console.log(`Type: ${type}`);
      console.log(`Subject: ${subject}`);
      console.log(`Content: ${html}`);
      console.log("------------------------\n");
    } else {
      await sgMail.send({
        to,
        from: process.env.SENDGRID_FROM_EMAIL,
        subject,
        html,
      });
    }

    await NotificationLog.create({
      user_id: userId,
      type,
      email_sent_to: to,
      subject,
      status: "SENT",
    });
  } catch (error) {
    console.error(`Email send failed (${type}) to ${to}:`, error.message);
    await NotificationLog.create({
      user_id: userId,
      type,
      email_sent_to: to,
      subject,
      status: "FAILED",
      error_message: error.message,
    });
  }
};

export const sendVerificationEmail = async (email, name, token) => {
  const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
  const html = `
    <h2>Welcome to Charity Donation Platform, ${name}!</h2>
    <p>Please verify your email address by clicking the link below (valid for 24 hours):</p>
    <a href="${verifyUrl}">${verifyUrl}</a>
  `;

  await sendEmail({
    to: email,
    subject: "Verify Your Email - Charity Donation Platform",
    html,
  });
};

export const sendPasswordResetEmail = async (email, name, token) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
  const html = `
    <h2>Password Reset Request</h2>
    <p>Hi ${name}, click the link below to reset your password (valid for 15 minutes):</p>
    <a href="${resetUrl}">${resetUrl}</a>
    <p>If you did not request this, please ignore this email.</p>
  `;

  await sendEmail({
    to: email,
    subject: "Reset Your Password - Charity Donation Platform",
    html,
  });
};
export const sendCharityStatusEmail = async (
  email,
  organizationName,
  status,
  rejectionReason = null
) => {
  const isApproved = status === "APPROVED";
  const subject = isApproved
    ? `Congratulations! ${organizationName} is Approved`
    : `Update on Your Charity Registration - ${organizationName}`;

  const html = isApproved
    ? `
      <h2>Charity Approved!</h2>
      <p>Your organization <strong>${organizationName}</strong> has been approved by the Admin.</p>
      <p>You can now create fundraising projects and start receiving donations on the platform.</p>
    `
    : `
      <h2>Charity Registration Rejected</h2>
      <p>Your registration for <strong>${organizationName}</strong> was not approved.</p>
      <p><strong>Reason:</strong> ${
        rejectionReason || "Please review your submitted details and documents."
      }</p>
      <p>You can update your profile and documents to resubmit for review.</p>
    `;

  await sendEmail({ to: email, subject, html });
};

export const sendDonationConfirmationEmail = async ({
  userId,
  email,
  donorName,
  charityName,
  projectTitle,
  amount,
  receiptNumber,
}) => {
  const html = `
    <h2>Thank You for Your Donation, ${donorName}!</h2>
    <p>Your donation has been successfully received.</p>
    <ul>
      <li><strong>Charity:</strong> ${charityName}</li>
      <li><strong>Campaign:</strong> ${
        projectTitle || "Direct Charity Donation"
      }</li>
      <li><strong>Amount:</strong> INR ${Number(amount).toFixed(2)}</li>
      <li><strong>Receipt Number:</strong> ${receiptNumber}</li>
    </ul>
    <p>You can download your official PDF receipt anytime from your Donor Dashboard.</p>
  `;

  await sendEmail({
    to: email,
    subject: `Donation Confirmation - ${receiptNumber}`,
    html,
    userId,
    type: "DONATION_CONFIRMATION",
  });
};

export const sendImpactReportEmail = async ({
  userId,
  email,
  donorName,
  charityName,
  reportTitle,
  summary,
  fundsUtilized,
}) => {
  const html = `
    <h2>Impact Update from ${charityName}</h2>
    <p>Hi ${donorName}, see how your generous donation is making a difference:</p>
    <h3>${reportTitle}</h3>
    <p>${summary}</p>
    <p><strong>Funds Utilized:</strong> INR ${Number(fundsUtilized).toFixed(
      2
    )}</p>
    <p>Thank you for supporting ${charityName}!</p>
  `;

  await sendEmail({
    to: email,
    subject: `Impact Update: ${reportTitle} - ${charityName}`,
    html,
    userId,
    type: "IMPACT_UPDATE",
  });
};
export const sendDonorReminderEmail = async ({
  userId,
  email,
  donorName,
  projects,
}) => {
  const projectListHtml = projects
    .map(
      (p) =>
        `<li><strong>${p.title}</strong> (${
          p.Charity?.organization_name
        }) — Goal: INR ${Number(p.goal_amount).toFixed(
          2
        )} | Raised: INR ${Number(p.raised_amount).toFixed(2)}</li>`
    )
    .join("");

  const html = `
    <h2>Hi ${donorName}, These Campaigns Need Your Support!</h2>
    <p>The following verified charity campaigns are ending soon:</p>
    <ul>${projectListHtml}</ul>
    <p>Visit the platform to make a difference today. (You can turn off reminders anytime from your Profile Settings.)</p>
  `;

  await sendEmail({
    to: email,
    subject: "Campaigns Ending Soon - Charity Donation Platform",
    html,
    userId,
    type: "DONOR_REMINDER",
  });
};