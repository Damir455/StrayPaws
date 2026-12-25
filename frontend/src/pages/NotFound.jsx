import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="page-shell">
      <div className="container-page max-w-xl">
        <div className="card card-body text-center">
          <div aria-hidden="true" className="text-5xl">
            🐾
          </div>
          <p className="eyebrow mt-4">404</p>
          <h1 className="mt-1 text-3xl font-bold text-green-900">Page not found</h1>
          <p className="mt-2 text-gray-600">
            The page you&apos;re looking for doesn&apos;t exist or may have moved.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn btn-primary">
              Back to Home
            </Link>
            <Link to="/adoption" className="btn btn-secondary">
              Browse Animals
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
