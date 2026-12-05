import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  User,
  RefreshToken,
  EmailVerification,
  PasswordReset,
} from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshCookieOptions,
} from "../utils/generateTokens.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../services/emailService.js";
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role = "USER" } = req.body;

    const existingUser = await User.findOne({ where: { email } });

    // Case 1: User already exists AND is verified -> Block registration
    if (existingUser && existingUser.is_verified) {
      return next(new ApiError(409, "Email is already registered"));
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const adminStatus = role === "ADMIN" ? "PENDING" : "NONE";

    let user;

    if (existingUser && !existingUser.is_verified) {
      existingUser.name = name;
      existingUser.password = hashedPassword;
      existingUser.role = role;
      existingUser.admin_status = adminStatus;
      await existingUser.save();
      await EmailVerification.destroy({ where: { user_id: existingUser.id } });
      user = existingUser;
    } else {
      user = await User.create({
        name,
        email,
        password: hashedPassword,
        role,
        admin_status: adminStatus,
        is_verified: false,
        is_active: true,
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await EmailVerification.create({
      user_id: user.id,
      token: verificationToken,
      expires_at: expiresAt,
    });

    await sendVerificationEmail(user.email, user.name, verificationToken);

    res.status(201).json(
      new ApiResponse(
        201,
        "Registration successful. Please check your email to verify your account.",
        {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          admin_status: user.admin_status,
        }
      )
    );
  } catch (error) {
    next(error);
  }
};
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;

    const record = await EmailVerification.findOne({ where: { token } });
    if (!record) {
      return next(new ApiError(400, "Invalid verification token"));
    }

    if (new Date() > record.expires_at) {
      await record.destroy();
      return next(
        new ApiError(
          400,
          "Verification token has expired. Please request a new one."
        )
      );
    }
    await User.update({ is_verified: true }, { where: { id: record.user_id } });

    await record.destroy();

    res
      .status(200)
      .json(
        new ApiResponse(200, "Email verified successfully. You can now log in.")
      );
  } catch (error) {
    next(error);
  }
};
export const resendVerificationEmail = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            "If this email is registered, a verification link has been sent."
          )
        );
    }

    if (user.is_verified) {
      return next(new ApiError(400, "This email is already verified"));
    }

    await EmailVerification.destroy({ where: { user_id: user.id } });

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await EmailVerification.create({
      user_id: user.id,
      token: verificationToken,
      expires_at: expiresAt,
    });

    await sendVerificationEmail(user.email, user.name, verificationToken);

    res
      .status(200)
      .json(new ApiResponse(200, "Verification email resent successfully."));
  } catch (error) {
    next(error);
  }
};
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return next(new ApiError(401, "Invalid email or password"));
    }

    if (!user.is_verified) {
      return next(
        new ApiError(403, "Please verify your email before logging in")
      );
    }

    if (!user.is_active) {
      return next(
        new ApiError(403, "Your account has been suspended by Admin")
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return next(new ApiError(401, "Invalid email or password"));
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    await RefreshToken.create({
      user_id: user.id,
      token: refreshToken,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    user.last_login_at = new Date();
    await user.save();

    res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

    res.status(200).json(
      new ApiResponse(200, "Login successful", {
        accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          admin_status: user.admin_status,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};
export const refreshAccessToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return next(new ApiError(401, "Refresh token is missing"));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return next(new ApiError(401, "Invalid or expired refresh token"));
    }

    const storedToken = await RefreshToken.findOne({
      where: { token, user_id: decoded.id, is_revoked: false },
    });

    if (!storedToken || new Date() > storedToken.expires_at) {
      return next(new ApiError(401, "Refresh token is revoked or expired"));
    }

    const user = await User.findByPk(decoded.id);
    if (!user || !user.is_active) {
      return next(new ApiError(403, "User account is inactive"));
    }
    const newAccessToken = generateAccessToken(user);
    res.status(200).json(
      new ApiResponse(200, "Access token refreshed", {
        accessToken: newAccessToken,
      })
    );
  } catch (error) {
    next(error);
  }
};
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;

    if (token) {
      await RefreshToken.update({ is_revoked: true }, { where: { token } });
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    res.status(200).json(new ApiResponse(200, "Logged out successfully"));
  } catch (error) {
    next(error);
  }
};
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            "If this email is registered, a password reset link has been sent."
          )
        );
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await PasswordReset.create({
      user_id: user.id,
      token: resetToken,
      expires_at: expiresAt,
    });

    await sendPasswordResetEmail(user.email, user.name, resetToken);

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "If this email is registered, a password reset link has been sent."
        )
      );
  } catch (error) {
    next(error);
  }
};
export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    const record = await PasswordReset.findOne({
      where: { token, is_used: false },
    });

    if (!record || new Date() > record.expires_at) {
      return next(new ApiError(400, "Invalid or expired password reset token"));
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await User.update(
      { password: hashedPassword },
      { where: { id: record.user_id } }
    );

    record.is_used = true;
    await record.save();
    await RefreshToken.update(
      { is_revoked: true },
      { where: { user_id: record.user_id } }
    );

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Password reset successful. Please log in with your new password."
        )
      );
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return next(new ApiError(400, "Current password is incorrect"));
    }
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await RefreshToken.update(
      { is_revoked: true },
      { where: { user_id: user.id } }
    );

    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Password changed successfully. Please log in again."
        )
      );
  } catch (error) {
    next(error);
  }
};
export const getMe = async (req, res) => {
  res
    .status(200)
    .json(
      new ApiResponse(200, "User fetched successfully", { user: req.user })
    );
};
