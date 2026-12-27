import { Link, useLocation } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import { PLACEHOLDER_IMAGE, handleImageError } from "../utils/format";

function AnimalCard({ animal }) {
  const location = useLocation();
  const details = [animal.breed, animal.age, animal.gender, animal.size].filter(Boolean).join(" • ");

  return (
    <article className="card flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
      <div className="relative bg-green-50">
        <img
          src={animal.image || PLACEHOLDER_IMAGE}
          onError={handleImageError}
          alt={`${animal.name}, a ${animal.type.toLowerCase()} available at StrayPaws`}
          loading="lazy"
          className="aspect-square w-full object-contain"
        />
        <span className="absolute left-3 top-3">
          <StatusBadge status={animal.status} className="shadow-sm" />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold text-green-900">{animal.name}</h2>
          <span className="text-sm font-medium text-gray-500">{animal.type}</span>
        </div>

        {details && <p className="mt-1 text-sm text-gray-500">{details}</p>}

        <p className="mt-3 line-clamp-2 text-gray-600">{animal.description}</p>

        {animal.location && (
          <p className="mt-2 text-sm text-gray-500">
            <span aria-hidden="true">📍</span> {animal.location}
          </p>
        )}

        <Link
          to={`/animal/${animal.id}`}
          state={{ from: location.pathname + location.search }}
          className="btn btn-primary mt-4 w-full"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

export default AnimalCard;
