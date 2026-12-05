import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import CharityCard from "../components/CharityCard";

const Home = () => {
  const [charities, setCharities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchCharities = async () => {
    setLoading(true);
    try {
      const res = await api.get("/charities", {
        params: { search, category, location, sort, page, limit: 6 },
      });
      setCharities(res.data.data.charities || []);
      setTotalPages(res.data.data.totalPages || 1);
    } catch (err) {
      console.error("Failed to fetch charities:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCharities();
  }, [page, sort]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCharities();
  };

  return (
    <div className="container my-4">
      <div className="p-4 mb-4 bg-light rounded-3 shadow-sm text-center">
        <h2 className="fw-bold">Support Verified Charities</h2>
        <p className="text-muted mb-0">
          Discover approved NGOs, track live campaign progress, and donate
          securely with Razorpay.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <form onSubmit={handleFilterSubmit} className="row g-2 mb-4">
        <div className="col-md-4">
          <input
            type="text"
            className="form-control"
            placeholder="Search charity name or mission..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <input
            type="text"
            className="form-control"
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <input
            type="text"
            className="form-control"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <select
            className="form-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="name_desc">Name (Z-A)</option>
          </select>
        </div>
        <div className="col-md-2">
          <button type="submit" className="btn btn-primary w-100">
            Search
          </button>
        </div>
      </form>

      {/* Charities Grid */}
      {loading ? (
        <div className="text-center my-5">
          <div className="spinner-border text-primary" role="status"></div>
        </div>
      ) : charities.length === 0 ? (
        <div className="alert alert-info text-center">
          No approved charities found.
        </div>
      ) : (
        <div className="row">
          {charities.map((charity) => (
            <CharityCard key={charity.id} charity={charity} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
          <button
            className="btn btn-outline-primary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <button
            className="btn btn-outline-primary btn-sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Home;
