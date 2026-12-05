import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="container text-center mt-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (user.role === "ADMIN" && user.admin_status !== "APPROVED") {
    return (
      <div className="container mt-5">
        <div className="alert alert-warning text-center p-4 shadow-sm">
          <h4 className="alert-heading">Admin Approval Pending</h4>
          <p className="mb-0">
            Your admin request status is currently{" "}
            <strong>{user.admin_status}</strong>. Please wait until an existing
            Admin approves your account.
          </p>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
