import ApiError from "../utils/ApiError.js";
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Forbidden: Role (${req.user?.role}) is not allowed to access this resource`
        )
      );
    }
    if (req.user.role === "ADMIN" && req.user.admin_status !== "APPROVED") {
      return next(
        new ApiError(
          403,
          "Your admin request is pending approval. Please wait until an existing Admin approves your account."
        )
      );
    }

    next();
  };
};
