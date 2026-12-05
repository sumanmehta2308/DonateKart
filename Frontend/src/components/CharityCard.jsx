import { Link } from "react-router-dom";

const CharityCard = ({ charity }) => {
  return (
    <div className="col-md-4 mb-4">
      <div className="card h-100 shadow-sm">
        {charity.logo_url ? (
          <img
            src={charity.logo_url}
            className="card-img-top"
            alt={charity.organization_name}
            style={{ height: "180px", objectFit: "cover" }}
          />
        ) : (
          <div
            className="bg-light d-flex align-items-center justify-content-center text-muted"
            style={{ height: "180px" }}
          >
            No Logo
          </div>
        )}

        <div className="card-body d-flex flex-column">
          <div className="d-flex justify-content-between align-items-start mb-2">
            <h5 className="card-title mb-0">{charity.organization_name}</h5>
            <span className="badge bg-info text-dark">{charity.category}</span>
          </div>

          <p className="text-muted small mb-2">{charity.location}</p>
          <p className="card-text flex-grow-1">
            {charity.mission?.length > 100
              ? `${charity.mission.slice(0, 100)}...`
              : charity.mission}
          </p>

          <Link
            to={`/charities/${charity.id}`}
            className="btn btn-primary w-100 mt-2"
          >
            View & Donate
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CharityCard;
