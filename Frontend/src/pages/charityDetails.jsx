import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axiosInstance";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/formatCurrency";

const CharityDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [charity, setCharity] = useState(null);
  const [impactReports, setImpactReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("500");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [paying, setPaying] = useState(false);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const [charityRes, impactRes] = await Promise.all([
        api.get(`/charities/${id}`),
        api.get(`/impact-reports/charity/${id}`),
      ]);

      const charityData = charityRes.data.data;
      setCharity(charityData);
      setImpactReports(impactRes.data.data || []);

      const activeList = (charityData.Projects || []).filter(
        (p) => p.status === "ACTIVE"
      );

      setSelectedProjectId((prevId) => {
        const stillValid = activeList.some(
          (p) => String(p.id) === String(prevId)
        );
        if (stillValid) return prevId;
        return activeList.length > 0 ? String(activeList[0].id) : "";
      });
    } catch (err) {
      setStatusMsg({ type: "danger", text: "Charity not found." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedProjectId("");
    fetchDetails();
  }, [id]);

  const handleDonate = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }

    if (!window.Razorpay) {
      setStatusMsg({
        type: "danger",
        text: "Razorpay checkout failed to load. Please refresh the page.",
      });
      return;
    }

    setStatusMsg({ type: "", text: "" });
    setPaying(true);

    try {
      const orderRes = await api.post("/donations/create-order", {
        charity_id: Number(id),
        project_id: selectedProjectId ? Number(selectedProjectId) : null,
        amount: Number(amount),
        is_anonymous: isAnonymous,
      });

      const {
        order_id,
        amount: amountInPaise,
        currency,
        razorpay_key_id,
      } = orderRes.data.data;

      const options = {
        key: razorpay_key_id,
        amount: amountInPaise,
        currency,
        name: charity.organization_name,
        description: selectedProjectId
          ? "Project Campaign Donation"
          : "Direct Charity Donation",
        order_id,
        handler: async (response) => {
          try {
            await api.post("/donations/verify-payment", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setStatusMsg({
              type: "success",
              text: "Thank you! Your donation was successful. You can download your PDF receipt from My Donations.",
            });
            fetchDetails();
          } catch (verifyErr) {
            setStatusMsg({
              type: "danger",
              text:
                verifyErr.response?.data?.message ||
                "Payment verification failed.",
            });
          }
        },
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: { color: "#0d6efd" },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", async (response) => {
        try {
          await api.post("/donations/payment-failed", {
            razorpay_order_id: order_id,
            failure_reason: response.error?.description || "Payment failed",
          });
        } catch (err) {
          console.error(err);
        }
        setStatusMsg({
          type: "danger",
          text: `Payment failed: ${
            response.error?.description || "Please try again."
          }`,
        });
      });

      rzp.open();
    } catch (err) {
      setStatusMsg({
        type: "danger",
        text: err.response?.data?.message || "Could not initiate donation.",
      });
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="container text-center mt-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  if (!charity) {
    return (
      <div className="container mt-5">
        <div className="alert alert-danger">Charity not found.</div>
      </div>
    );
  }

  const activeProjects = (charity.Projects || []).filter(
    (p) => p.status === "ACTIVE"
  );

  return (
    <div className="container my-4">
      {statusMsg.text && (
        <div className={`alert alert-${statusMsg.type}`}>{statusMsg.text}</div>
      )}

      <div className="row">
        <div className="col-md-8">
          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <div className="d-flex align-items-center gap-3 mb-3">
                {charity.logo_url && (
                  <img
                    src={charity.logo_url}
                    alt={charity.organization_name}
                    className="rounded"
                    style={{
                      width: "70px",
                      height: "70px",
                      objectFit: "cover",
                    }}
                  />
                )}
                <div>
                  <h3 className="mb-1">{charity.organization_name}</h3>
                  <span className="badge bg-info text-dark me-2">
                    {charity.category}
                  </span>
                  <span className="text-muted small">{charity.location}</span>
                </div>
              </div>
              <p className="fw-semibold">{charity.mission}</p>
              <p className="text-muted">{charity.description}</p>
              {charity.website && (
                <a href={charity.website} target="_blank" rel="noreferrer">
                  Visit Website
                </a>
              )}
            </div>
          </div>

          <h4 className="mb-3">Campaigns / Projects</h4>
          {charity.Projects?.length === 0 ? (
            <div className="alert alert-light border">
              No active projects yet. You can still donate directly!
            </div>
          ) : (
            charity.Projects.map((project) => {
              const progress =
                project.progress_percentage !== undefined
                  ? project.progress_percentage
                  : project.goal_amount > 0
                  ? Math.min(
                      Math.round(
                        (Number(project.raised_amount) /
                          Number(project.goal_amount)) *
                          100
                      ),
                      100
                    )
                  : 0;

              return (
                <div className="card shadow-sm mb-3" key={project.id}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h5 className="mb-0">{project.title}</h5>
                      <span
                        className={`badge ${
                          project.status === "COMPLETED"
                            ? "bg-success"
                            : "bg-primary"
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                    <p className="text-muted small">{project.description}</p>

                    <div className="progress mb-2" style={{ height: "18px" }}>
                      <div
                        className="progress-bar bg-success"
                        role="progressbar"
                        style={{ width: `${progress}%` }}
                      >
                        {progress}%
                      </div>
                    </div>

                    <div className="d-flex justify-content-between small">
                      <span>
                        Raised:{" "}
                        <strong>{formatCurrency(project.raised_amount)}</strong>
                      </span>
                      <span>
                        Goal:{" "}
                        <strong>{formatCurrency(project.goal_amount)}</strong>
                      </span>
                      <span>
                        Deadline:{" "}
                        {new Date(project.deadline).toLocaleDateString("en-IN")}
                      </span>
                    </div>

                    {project.status === "ACTIVE" && (
                      <button
                        type="button"
                        className={`btn btn-sm mt-2 ${
                          String(selectedProjectId) === String(project.id)
                            ? "btn-success"
                            : "btn-outline-primary"
                        }`}
                        onClick={() => setSelectedProjectId(String(project.id))}
                      >
                        {String(selectedProjectId) === String(project.id)
                          ? "Selected for Donation ✓"
                          : "Select this Campaign to Donate"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          <h4 className="mt-4 mb-3">Impact Reports</h4>
          {impactReports.length === 0 ? (
            <div className="alert alert-light border">
              No impact reports published yet.
            </div>
          ) : (
            impactReports.map((report) => (
              <div
                className="card shadow-sm mb-3 border-start border-success border-4"
                key={report.id}
              >
                <div className="card-body">
                  <h6 className="fw-bold">{report.title}</h6>
                  <p className="mb-1">{report.summary}</p>
                  <small className="text-muted">
                    Funds Utilized:{" "}
                    <strong>{formatCurrency(report.funds_utilized)}</strong> |
                    Date:{" "}
                    {new Date(
                      report.report_date ||
                        report.createdAt ||
                        report.created_at
                    ).toLocaleDateString("en-IN")}
                  </small>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm sticky-top" style={{ top: "20px" }}>
            <div className="card-body">
              <h4 className="card-title mb-3">Make a Donation</h4>
              <form onSubmit={handleDonate}>
                <div className="mb-3">
                  <label className="form-label">
                    Select Campaign (Optional)
                  </label>
                  <select
                    className="form-select"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                  >
                    <option value="">Direct Charity Donation</option>
                    {activeProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Amount (INR)</label>
                  <input
                    type="number"
                    className="form-control"
                    min={10}
                    max={1000000}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                <div className="form-check mb-3">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    id="anonCheck"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                  />
                  <label className="form-check-label" htmlFor="anonCheck">
                    Donate Anonymously
                  </label>
                </div>

                <button
                  type="submit"
                  className="btn btn-success w-100"
                  disabled={paying}
                >
                  {paying
                    ? "Processing..."
                    : `Donate ${formatCurrency(amount)}`}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CharityDetails;
