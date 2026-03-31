import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import CourseGraph from "./pages/CourseGraph";
import Login from "./pages/Login";

import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import ContentManager from "./pages/ContentManager";
import Assignments from "./pages/Assignments";
import AISettings from "./pages/AISettings";
import EvaluationQueue from "./pages/EvaluationQueue";
import Insights from "./pages/Insights";
import Reports from "./pages/Reports";
import LiveClassroom from "./pages/LiveClassroom";
import Certificates from "./pages/Certificates";
import Profile from "./pages/Profile";

function AppLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600">
        Loading…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />
      <main className="flex-1 min-h-screen overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/content" element={<ContentManager />} />
        <Route path="/assignments" element={<Assignments />} />
        <Route path="/ai-settings" element={<AISettings />} />
        <Route path="/evaluation" element={<EvaluationQueue />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/live" element={<LiveClassroom />} />
        <Route path="/certificates" element={<Certificates />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/course/:id" element={<CourseGraph />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
