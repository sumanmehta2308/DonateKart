import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axiosInstance";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("Verifying your email...");
  const hasCalledRef = useRef(false);

  useEffect(() => {
    if (hasCalledRef.current) return;
    hasCalledRef.current = true;

    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    const verify = async () => {
      try {
        const res = await api.get(`/auth/verify-email?token=${token}`);
        setStatus("success");
        setMessage(res.data.message || "Email verified successfully!");
      } catch (err) {
        setStatus("error");
        setMessage(
          err.response?.data?.message || "Verification failed or link expired."
        );
      }
    };

    verify();
  }, [searchParams]);

  return (
    <div className="container mt-5 text-center">
      <div className="card shadow-sm mx-auto p-4" style={{ maxWidth: "500px" }}>
        <h3 className="mb-3">Email Verification</h3>
        <div
          className={`alert ${
            status === "success"
              ? "alert-success"
              : status === "error"
              ? "alert-danger"
              : "alert-info"
          }`}
        >
          {message}
        </div>
        {status === "success" && (
          <Link to="/login" className="btn btn-primary">
            Proceed to Login
          </Link>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
