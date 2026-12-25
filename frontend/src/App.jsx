import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import { ROLES, STAFF_ROLES } from "./constants";

import Home from "./pages/Home";
import Adoption from "./pages/Adoption";
import AnimalDetails from "./pages/AnimalDetails";
import ReportAnimal from "./pages/ReportAnimal";
import ActiveReports from "./pages/ActiveReports";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Applications from "./pages/Applications";
import ApplicationDetails from "./pages/ApplicationDetails";
import AdminAnimals from "./pages/AdminAnimals";
import AdminAnimalForm from "./pages/AdminAnimalForm";
import AdminUsers from "./pages/AdminUsers";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F2]">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/adoption" element={<Adoption />} />
          <Route path="/animal/:id" element={<AnimalDetails />} />
          <Route path="/reports" element={<ActiveReports />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Authenticated (any role) */}
          <Route
            path="/report"
            element={
              <ProtectedRoute>
                <ReportAnimal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Staff (Volunteer + Shelter) */}
          <Route
            path="/applications"
            element={
              <ProtectedRoute roles={STAFF_ROLES}>
                <Applications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/applications/:id"
            element={
              <ProtectedRoute roles={STAFF_ROLES}>
                <ApplicationDetails />
              </ProtectedRoute>
            }
          />

          {/* Shelter admin only */}
          <Route
            path="/admin/animals"
            element={
              <ProtectedRoute roles={[ROLES.SHELTER]}>
                <AdminAnimals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/animals/new"
            element={
              <ProtectedRoute roles={[ROLES.SHELTER]}>
                <AdminAnimalForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/animals/:id/edit"
            element={
              <ProtectedRoute roles={[ROLES.SHELTER]}>
                <AdminAnimalForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute roles={[ROLES.SHELTER]}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />

          <Route path="/dashboard/applications" element={<Navigate to="/applications" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
