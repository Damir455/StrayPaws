import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import PageLoader from "./Loading";

export function Forbidden() {
  return (
    <div className="page-shell">
      <div className="container-page max-w-xl">
        <div className="card card-body text-center">
          <div aria-hidden="true" className="text-5xl">
            🔒
          </div>
          <h1 className="mt-4 text-2xl font-bold text-green-900">Access denied</h1>
          <p className="mt-2 text-gray-600">
            You don&apos;t have permission to view this page. If you believe this is a mistake,
            contact a Shelter administrator.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard" className="btn btn-primary">
              Go to Dashboard
            </Link>
            <Link to="/" className="btn btn-secondary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Guards a route: unauthenticated users are redirected to /login, and
 * authenticated users without one of the allowed roles see an "Access denied"
 * screen. The backend enforces the same rules on every API call, so this is
 * only a UX layer.
 */
function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader label="Checking your session..." />;
  }

  if (!user) {
    return (
      <Navigate to="/login" replace />
    );
  }

  if (roles && RolesNotAllowed(roles, user.role)) {
    return <Forbidden />;
  }

  return children;
}

function RolesNotAllowed(roles, userRole) {
  return !roles.includes(userRole);
}

export default ProtectedRoute;
