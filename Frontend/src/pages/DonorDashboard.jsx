import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { formatCurrency } from "../utils/formatCurrency";

const DonorDashboard = () => {
  const [profile, setProfile] = useState({
    name: "",
    phone: "",
    address: "",
    email_reminders_enabled: true,
  });
  const [donations, setDonations] = useState([]);
  const [totalDonated, setTotalDonated] = useState(0);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [profileRes, historyRes] = await Promise.all([
        api.get("/users/profile"),
        api.get("/users/donations"),
      ]);
      const u = profileRes.data.data;
      setProfile({
        name: u.name || "",
        phone: u.phone || "",
        address: u.address || "",
        email_reminders_enabled: Boolean(u.email_reminders_enabled),
      });
      setDonations(historyRes.data.data.donations || []);
      setTotalDonated(historyRes.data.data.total_donated_amount || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      await api.put("/users/profile", profile);
      setMsg("Profile updated successfully!");
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to update profile.");
    }
  };

  const handleDownloadReceipt = async (donationId, receiptNo) => {
    try {
      const res = await api.get(`/donations/${donationId}/receipt`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Receipt-${receiptNo || donationId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Failed to download PDF receipt.");
    }
  };

  if (loading) {
    return (
      <div className="container text-center mt-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  return (
    <div className="container my-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3>Donor Dashboard</h3>
        <div className="badge bg-success fs-6 p-2">
          Total Donated: {formatCurrency(totalDonated)}
        </div>
      </div>

      <div className="row">
        {/* Profile Form */}
        <div className="col-md-4 mb-4">
          <div className="card shadow-sm">
            <div className="card-body">
              <h5 className="card-title mb-3">Profile Settings</h5>
              {msg && <div className="alert alert-info py-2">{msg}</div>}
              <form onSubmit={handleProfileUpdate}>
                <div className="mb-2">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profile.name}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profile.phone}
                    onChange={(e) =>
                      setProfile({ ...profile, phone: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={profile.address}
                    onChange={(e) =>
                      setProfile({ ...profile, address: e.target.value })
                    }
                  />
                </div>
                <div className="form-check mb-3">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    id="reminderCheck"
                    checked={profile.email_reminders_enabled}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        email_reminders_enabled: e.target.checked,
                      })
                    }
                  />
                  <label className="form-check-label" htmlFor="reminderCheck">
                    Receive weekly campaign reminders
                  </label>
                </div>
                <button type="submit" className="btn btn-primary w-100">
                  Save Profile
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Donation History Table */}
        <div className="col-md-8">
          <div className="card shadow-sm">
            <div className="card-body">
              <h5 className="card-title mb-3">My Donation History</h5>
              {donations.length === 0 ? (
                <div className="alert alert-light border">
                  You have not made any donations yet.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Charity / Project</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {donations.map((d) => (
                        <tr key={d.id}>
                          <td>
                            {new Date(
                              d.createdAt || d.created_at
                            ).toLocaleDateString("en-IN")}
                          </td>
                          <td>
                            <strong>{d.Charity?.organization_name}</strong>
                            <div className="small text-muted">
                              {d.Project ? d.Project.title : "Direct Donation"}
                            </div>
                          </td>
                          <td>{formatCurrency(d.amount)}</td>
                          <td>
                            <span
                              className={`badge ${
                                d.payment_status === "SUCCESS"
                                  ? "bg-success"
                                  : d.payment_status === "FAILED"
                                  ? "bg-danger"
                                  : d.payment_status === "REFUNDED"
                                  ? "bg-secondary"
                                  : "bg-warning text-dark"
                              }`}
                            >
                              {d.payment_status}
                            </span>
                          </td>
                          <td>
                            {d.payment_status === "SUCCESS" ? (
                              <button
                                className="btn btn-outline-primary btn-sm"
                                onClick={() =>
                                  handleDownloadReceipt(d.id, d.receipt_number)
                                }
                              >
                                Download PDF
                              </button>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonorDashboard;
