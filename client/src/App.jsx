import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import Loader from "./components/common/Loader";
import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleProtectedRoute from "./routes/RoleProtectedRoute";

// Public pages
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

// Lazy-loaded authenticated pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Projects = lazy(() => import("./pages/Projects"));
const AllBugs = lazy(() => import("./pages/AllBugs"));
const ReportBug = lazy(() => import("./pages/ReportBug"));
const BugDetails = lazy(() => import("./pages/BugDetails"));
const KanbanBoard = lazy(() => import("./pages/KanbanBoard"));
const MyBugs = lazy(() => import("./pages/MyBugs"));
const Team = lazy(() => import("./pages/Team"));
const Profile = lazy(() => import("./pages/Profile"));

function AppToaster() {
  const { isDark } = useTheme();
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3800,
        style: {
          background: isDark ? "#0f172a" : "#ffffff",
          color: isDark ? "#f1f5f9" : "#0f172a",
          border: `1px solid ${isDark ? "#1e293b" : "#e2e8f0"}`,
          borderRadius: "12px",
          fontSize: "13px",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15)",
        },
        success: {
          iconTheme: { primary: "#16a34a", secondary: "#ffffff" },
        },
        error: {
          iconTheme: { primary: "#dc2626", secondary: "#ffffff" },
        },
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppToaster />
            <Suspense fallback={<Loader fullScreen label="Loading page..." />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected Workspace Routes */}
                <Route
                  element={
                    <ProtectedRoute>
                      <MainLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/bugs" element={<AllBugs />} />
                  <Route path="/bugs/report" element={<ReportBug />} />
                  <Route path="/bugs/:id" element={<BugDetails />} />
                  <Route path="/kanban" element={<KanbanBoard />} />
                  <Route path="/my-bugs" element={<MyBugs />} />
                  <Route
                    path="/team"
                    element={
                      <RoleProtectedRoute roles={["admin"]}>
                        <Team />
                      </RoleProtectedRoute>
                    }
                  />
                  <Route path="/profile" element={<Profile />} />
                </Route>

                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
