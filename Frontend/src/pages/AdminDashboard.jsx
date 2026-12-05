import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { formatCurrency } from "../utils/formatCurrency";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("charities");
  const [stats, setStats] = useState(null);
  const [charities, setCharities] = useState([]);
  const [pendingAdmins, setPendingAdmins] = useState([]);
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchAllAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, charitiesRes, adminsRes, usersRes, donationsRes] =
        await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/charities?limit=50"),
          api.get("/admin/admins/pending"),
          api.get("/admin/users?limit=50"),
          api.get("/admin/donations?limit=50"),
        ]);
      setStats(statsRes.data.data);
      setCharities(charitiesRes.data.data.charities || []);
      setPendingAdmins(adminsRes.data.data || []);
      setUsers(usersRes.data.data.users || []);
      setDonations(donationsRes.data.data.donations || []);
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllAdminData();
  }, []);

  const handleApproveCharity = async (id) => {
    await api.patch(`/admin/charities/${id}/approve`);
    setMsg("Charity approved successfully.");
    fetchAllAdminData();
  };

  const handleRejectCharity = async (id) => {
    const reason = window.prompt("Enter rejection reason:");
    if (!reason) return;
    await api.patch(`/admin/charities/${id}/reject`, {
      rejection_reason: reason,
    });
    setMsg("Charity rejected.");
    fetchAllAdminData();
  };

  const handleAdminAction = async (id, action) => {
    await api.patch(`/admin/admins/${id}/${action}`);
    setMsg(`Admin request ${action}d.`);
    fetchAllAdminData();
  };

  const handleToggleUser = async (id) => {
    try {
      const res = await api.patch(`/admin/users/${id}/toggle-status`);
      setMsg(res.data.message);
      fetchAllAdminData();
    } catch (err) {
      setMsg(err.response?.data?.message || "Action failed.");
    }
  };

  const handleRefund = async (id) => {
    if (!window.confirm("Refund this donation via Razorpay?")) return;
    try {
      await api.post(`/donations/${id}/refund`);
      setMsg("Donation refunded successfully.");
      fetchAllAdminData();
    } catch (err) {
      setMsg(err.response?.data?.message || "Refund failed.");
    }
  };

  const handleTriggerReminders = async () => {
    try {
      const res = await api.post("/admin/trigger-reminders");
      setMsg(
        `Reminders triggered! Projects: ${res.data.data.projects_found}, Donors Notified: ${res.data.data.donors_notified}`
      );
    } catch (err) {
      setMsg("Failed to trigger reminders.");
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
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3>Admin Dashboard</h3>
        <button
          className="btn btn-outline-primary btn-sm"
          onClick={handleTriggerReminders}
        >
          Trigger Weekly Reminders Now
        </button>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {/* Stats Row */}
      {stats && (
        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <div className="card text-center p-3 shadow-sm">
              <small className="text-muted">Total Raised</small>
              <h4 className="text-success mb-0">
                {formatCurrency(stats.total_amount_raised)}
              </h4>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card text-center p-3 shadow-sm">
              <small className="text-muted">Total Users</small>
              <h4 className="mb-0">{stats.total_users}</h4>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card text-center p-3 shadow-sm">
              <small className="text-muted">Approved / Pending Charities</small>
              <h4 className="mb-0">
                {stats.approved_charities} / {stats.pending_charities}
              </h4>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card text-center p-3 shadow-sm">
              <small className="text-muted">Successful Donations</small>
              <h4 className="mb-0">{stats.total_successful_donations}</h4>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "charities" ? "active" : ""}`}
            onClick={() => setActiveTab("charities")}
          >
            Charities ({charities.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "admins" ? "active" : ""}`}
            onClick={() => setActiveTab("admins")}
          >
            Pending Admins ({pendingAdmins.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            Users ({users.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "donations" ? "active" : ""}`}
            onClick={() => setActiveTab("donations")}
          >
            Donations ({donations.length})
          </button>
        </li>
      </ul>

      {/* Tab 1: Charities */}
      {activeTab === "charities" && (
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th>Organization</th>
                <th>Category</th>
                <th>Document</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {charities.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.organization_name}</strong>
                    <div className="small text-muted">{c.User?.email}</div>
                  </td>
                  <td>{c.category}</td>
                  <td>
                    {c.document_url ? (
                      <a href={c.document_url} target="_blank" rel="noreferrer">
                        View Doc
                      </a>
                    ) : (
                      "N/A"
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        c.status === "APPROVED"
                          ? "bg-success"
                          : c.status === "REJECTED"
                          ? "bg-danger"
                          : "bg-warning text-dark"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="d-flex gap-2">
                    {c.status !== "APPROVED" && (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleApproveCharity(c.id)}
                      >
                        Approve
                      </button>
                    )}
                    {c.status !== "REJECTED" && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRejectCharity(c.id)}
                      >
                        Reject
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Pending Admins */}
      {activeTab === "admins" && (
        <div className="table-responsive">
          {pendingAdmins.length === 0 ? (
            <div className="alert alert-light border">
              No pending admin requests.
            </div>
          ) : (
            <table className="table table-bordered align-middle">
              <thead className="table-light">
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Verified</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingAdmins.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>{a.email}</td>
                    <td>{a.is_verified ? "Yes" : "No"}</td>
                    <td className="d-flex gap-2">
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleAdminAction(a.id, "approve")}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleAdminAction(a.id, "reject")}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 3: Users */}
      {activeTab === "users" && (
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <span
                      className={`badge ${
                        u.is_active ? "bg-success" : "bg-danger"
                      }`}
                    >
                      {u.is_active ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td>
                    <button
                      className={`btn btn-sm ${
                        u.is_active
                          ? "btn-outline-danger"
                          : "btn-outline-success"
                      }`}
                      onClick={() => handleToggleUser(u.id)}
                    >
                      {u.is_active ? "Block" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Donations */}
      {activeTab === "donations" && (
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th>Donor</th>
                <th>Charity</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {donations.map((d) => (
                <tr key={d.id}>
                  <td>{d.User?.name}</td>
                  <td>{d.Charity?.organization_name}</td>
                  <td>{formatCurrency(d.amount)}</td>
                  <td>
                    <span className="badge bg-secondary">
                      {d.payment_status}
                    </span>
                  </td>
                  <td>
                    {d.payment_status === "SUCCESS" ? (
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleRefund(d.id)}
                      >
                        Refund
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
  );
};

export default AdminDashboard;
