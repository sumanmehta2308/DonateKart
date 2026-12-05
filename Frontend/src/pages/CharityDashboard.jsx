import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { formatCurrency } from "../utils/formatCurrency";

const CharityDashboard = () => {
  const [charity, setCharity] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  // Charity Form
  const [charityForm, setCharityForm] = useState({
    organization_name: "",
    mission: "",
    description: "",
    category: "",
    location: "",
    website: "",
    registration_number: "",
  });
  const [logoFile, setLogoFile] = useState(null);
  const [docFile, setDocFile] = useState(null);

  // Project Form
  const [projectForm, setProjectForm] = useState({
    title: "",
    description: "",
    goal_amount: "",
    deadline: "",
  });
  const [projectImage, setProjectImage] = useState(null);

  // Impact Report Form
  const [impactForm, setImpactForm] = useState({
    title: "",
    summary: "",
    funds_utilized: "",
    project_id: "",
  });

  const fetchCharityData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/charities/my-profile");
      const data = res.data.data;
      setCharity(data);
      setCharityForm({
        organization_name: data.organization_name || "",
        mission: data.mission || "",
        description: data.description || "",
        category: data.category || "",
        location: data.location || "",
        website: data.website || "",
        registration_number: data.registration_number || "",
      });

      const projRes = await api.get("/projects/my-projects");
      setProjects(projRes.data.data || []);
    } catch (err) {
      setCharity(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCharityData();
  }, []);

  const handleCharitySubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    const formData = new FormData();
    Object.entries(charityForm).forEach(([key, val]) => {
      if (val !== "") formData.append(key, val);
    });
    if (logoFile) formData.append("logo", logoFile);
    if (docFile) formData.append("document", docFile);

    try {
      if (charity) {
        await api.put("/charities/profile", formData);
        setMsg("Charity profile updated successfully!");
      } else {
        await api.post("/charities/register", formData);
        setMsg("Charity registered! Waiting for Admin approval.");
      }
      fetchCharityData();
    } catch (err) {
      setMsg(err.response?.data?.message || "Error saving charity profile.");
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setMsg("");
    const formData = new FormData();
    Object.entries(projectForm).forEach(([key, val]) =>
      formData.append(key, val)
    );
    if (projectImage) formData.append("image", projectImage);

    try {
      await api.post("/projects", formData);
      setMsg("Project created successfully!");
      setProjectForm({
        title: "",
        description: "",
        goal_amount: "",
        deadline: "",
      });
      setProjectImage(null);
      fetchCharityData();
    } catch (err) {
      setMsg(err.response?.data?.message || "Error creating project.");
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (!window.confirm("Are you sure you want to delete this project?"))
      return;
    try {
      await api.delete(`/projects/${projectId}`);
      setMsg("Project deleted successfully.");
      fetchCharityData();
    } catch (err) {
      setMsg(err.response?.data?.message || "Could not delete project.");
    }
  };

  const handleCreateImpact = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      const res = await api.post("/impact-reports", {
        ...impactForm,
        funds_utilized: Number(impactForm.funds_utilized),
        project_id: impactForm.project_id
          ? Number(impactForm.project_id)
          : null,
      });
      setMsg(
        `Impact report published! Notified ${res.data.data.donors_notified} unique donors.`
      );
      setImpactForm({
        title: "",
        summary: "",
        funds_utilized: "",
        project_id: "",
      });
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to publish impact report.");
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
        <h3>Charity Dashboard</h3>
        {charity && (
          <span
            className={`badge fs-6 ${
              charity.status === "APPROVED"
                ? "bg-success"
                : charity.status === "REJECTED"
                ? "bg-danger"
                : "bg-warning text-dark"
            }`}
          >
            Status: {charity.status}
          </span>
        )}
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {charity?.status === "REJECTED" && (
        <div className="alert alert-danger">
          <strong>Rejection Reason:</strong> {charity.rejection_reason} — Update
          your details below to re-apply.
        </div>
      )}

      {/* Charity Profile Form */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h5 className="card-title mb-3">
            {charity ? "Update Charity Profile" : "Register Your Charity"}
          </h5>
          <form onSubmit={handleCharitySubmit} className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Organization Name</label>
              <input
                type="text"
                className="form-control"
                value={charityForm.organization_name}
                onChange={(e) =>
                  setCharityForm({
                    ...charityForm,
                    organization_name: e.target.value,
                  })
                }
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Registration Number</label>
              <input
                type="text"
                className="form-control"
                value={charityForm.registration_number}
                onChange={(e) =>
                  setCharityForm({
                    ...charityForm,
                    registration_number: e.target.value,
                  })
                }
                disabled={Boolean(charity)}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Category</label>
              <input
                type="text"
                className="form-control"
                placeholder="Education, Health, Food..."
                value={charityForm.category}
                onChange={(e) =>
                  setCharityForm({ ...charityForm, category: e.target.value })
                }
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-control"
                value={charityForm.location}
                onChange={(e) =>
                  setCharityForm({ ...charityForm, location: e.target.value })
                }
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Website (Optional)</label>
              <input
                type="url"
                className="form-control"
                value={charityForm.website}
                onChange={(e) =>
                  setCharityForm({ ...charityForm, website: e.target.value })
                }
              />
            </div>
            <div className="col-12">
              <label className="form-label">Mission</label>
              <input
                type="text"
                className="form-control"
                value={charityForm.mission}
                onChange={(e) =>
                  setCharityForm({ ...charityForm, mission: e.target.value })
                }
                required
              />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                rows={3}
                value={charityForm.description}
                onChange={(e) =>
                  setCharityForm({
                    ...charityForm,
                    description: e.target.value,
                  })
                }
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Logo Image</label>
              <input
                type="file"
                className="form-control"
                onChange={(e) => setLogoFile(e.target.files[0])}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">
                Registration Document (Image/PDF)
              </label>
              <input
                type="file"
                className="form-control"
                onChange={(e) => setDocFile(e.target.files[0])}
              />
            </div>
            <div className="col-12">
              <button type="submit" className="btn btn-primary">
                {charity ? "Update Profile" : "Submit for Approval"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Only Approved Charities can manage Projects & Impact Reports */}
      {charity?.status === "APPROVED" && (
        <div className="row">
          {/* Create Project */}
          <div className="col-md-6 mb-4">
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">Create New Project</h5>
                <form onSubmit={handleCreateProject}>
                  <div className="mb-2">
                    <label className="form-label">Title</label>
                    <input
                      type="text"
                      className="form-control"
                      value={projectForm.title}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          title: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={projectForm.description}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          description: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <div className="row mb-2">
                    <div className="col">
                      <label className="form-label">Goal Amount (INR)</label>
                      <input
                        type="number"
                        className="form-control"
                        min={100}
                        value={projectForm.goal_amount}
                        onChange={(e) =>
                          setProjectForm({
                            ...projectForm,
                            goal_amount: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="col">
                      <label className="form-label">Deadline</label>
                      <input
                        type="date"
                        className="form-control"
                        value={projectForm.deadline}
                        onChange={(e) =>
                          setProjectForm({
                            ...projectForm,
                            deadline: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Cover Image</label>
                    <input
                      type="file"
                      className="form-control"
                      onChange={(e) => setProjectImage(e.target.files[0])}
                    />
                  </div>
                  <button type="submit" className="btn btn-success w-100">
                    Create Project
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Publish Impact Report */}
          <div className="col-md-6 mb-4">
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">Publish Impact Report</h5>
                <form onSubmit={handleCreateImpact}>
                  <div className="mb-2">
                    <label className="form-label">Report Title</label>
                    <input
                      type="text"
                      className="form-control"
                      value={impactForm.title}
                      onChange={(e) =>
                        setImpactForm({ ...impactForm, title: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Project (Optional)</label>
                    <select
                      className="form-select"
                      value={impactForm.project_id}
                      onChange={(e) =>
                        setImpactForm({
                          ...impactForm,
                          project_id: e.target.value,
                        })
                      }
                    >
                      <option value="">General Charity Impact</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Funds Utilized (INR)</label>
                    <input
                      type="number"
                      className="form-control"
                      min={0}
                      value={impactForm.funds_utilized}
                      onChange={(e) =>
                        setImpactForm({
                          ...impactForm,
                          funds_utilized: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Summary</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={impactForm.summary}
                      onChange={(e) =>
                        setImpactForm({
                          ...impactForm,
                          summary: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary w-100">
                    Publish & Notify Donors
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* My Projects List */}
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">My Projects</h5>
                {projects.length === 0 ? (
                  <p className="text-muted mb-0">No projects created yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-bordered align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Title</th>
                          <th>Raised / Goal</th>
                          <th>Deadline</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projects.map((p) => (
                          <tr key={p.id}>
                            <td>{p.title}</td>
                            <td>
                              {formatCurrency(p.raised_amount)} /{" "}
                              {formatCurrency(p.goal_amount)} (
                              {p.progress_percentage}%)
                            </td>
                            <td>
                              {new Date(p.deadline).toLocaleDateString("en-IN")}
                            </td>
                            <td>
                              <span className="badge bg-secondary">
                                {p.status}
                              </span>
                            </td>
                            <td>
                              <button
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDeleteProject(p.id)}
                              >
                                Delete
                              </button>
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
      )}
    </div>
  );
};

export default CharityDashboard;
