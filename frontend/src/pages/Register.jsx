import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";

function Register() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="page-shell flex items-center justify-center">
      <form
        method="post"
        action="/api/auth/register"
        className="card card-body w-full max-w-md p-6 sm:p-8"
      >
        <input type="hidden" name="returnTo" value="/register" />

        <h1 className="text-center text-3xl font-bold text-green-900">Create an Account</h1>
        <p className="mb-6 mt-2 text-center text-gray-600">
          Join our community and help animals in need.
        </p>

        {error && (
          <Alert type="error" className="mb-5">
            {error}
          </Alert>
        )}

        <div className="mb-4">
          <label htmlFor="name" className="label">
            Full Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            className="input"
            minLength={2}
            maxLength={80}
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            className="input"
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            className="input"
            minLength={8}
            maxLength={72}
            aria-describedby="password-hint"
            required
          />
          <p id="password-hint" className="mt-1 text-xs text-gray-500">
            At least 8 characters.
          </p>
        </div>

        <div className="mb-6">
          <label htmlFor="confirm-password" className="label">
            Confirm Password
          </label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="input"
            minLength={8}
            maxLength={72}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary w-full">
          Register
        </button>

        <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-xs leading-relaxed text-green-900">
          New accounts are created as Citizens. Volunteer and Shelter roles are assigned by a
          Shelter administrator.
        </p>

        <p className="mt-5 text-center text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="link">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Register;
