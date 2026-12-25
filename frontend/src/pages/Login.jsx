import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";

function Login() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const success = searchParams.get("success");
  const error = searchParams.get("error");

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="page-shell flex items-center justify-center">
      <form method="post" action="/api/auth/login" className="card card-body w-full max-w-md p-6 sm:p-8">
        <input type="hidden" name="returnTo" value="/login" />

        <h1 className="text-center text-3xl font-bold text-green-900">Welcome Back</h1>
        <p className="mb-6 mt-2 text-center text-gray-600">Login to your StrayPaws account.</p>

        {success && (
          <Alert type="success" className="mb-5">
            {success}
          </Alert>
        )}
        {error && (
          <Alert type="error" className="mb-5">
            {error}
          </Alert>
        )}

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

        <div className="mb-6">
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            className="input"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary w-full">
          Login
        </button>

        <p className="mt-5 text-center text-gray-600">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="link">
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
