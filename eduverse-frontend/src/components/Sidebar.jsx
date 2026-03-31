import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  ClipboardList,
  Settings,
  CheckSquare,
  BarChart,
  FileBarChart,
  Video,
  Award,
  User,
  LogOut,
} from "lucide-react";

const baseNav =
  "flex gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors";

const linkClass = ({ isActive }) =>
  `${baseNav} items-start ${
    isActive
      ? "bg-indigo-600 text-white shadow-md"
      : "text-slate-300 hover:bg-slate-800 hover:text-white"
  }`;

const linkClassSimple = ({ isActive }) =>
  `${baseNav} items-center ${
    isActive
      ? "bg-indigo-600 text-white shadow-md"
      : "text-slate-300 hover:bg-slate-800 hover:text-white"
  }`;

export default function Sidebar() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();

  return (
    <aside className="w-64 shrink-0 min-h-screen bg-slate-900 text-white flex flex-col border-r border-slate-800">
      <div className="p-5 border-b border-slate-800">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
          Adaptive LMS
        </p>
        <h1 className="text-lg font-bold mt-1">Faculty Dashboard</h1>
        {user && (
          <p className="text-xs text-slate-400 mt-2 truncate" title={user.email}>
            {user.username}
          </p>
        )}
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          <li>
            <NavLink to="/" end className={linkClass} title="Command Center">
              <LayoutDashboard size={18} className="shrink-0 mt-0.5" />
              <span className="flex flex-col items-start leading-tight">
                <span>Dashboard</span>
                <span className="text-[10px] font-normal text-slate-500">
                  Command Center
                </span>
              </span>
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/courses"
              className={linkClass}
              title="Graph Architect Studio"
            >
              <BookOpen size={18} className="shrink-0 mt-0.5" />
              <span className="flex flex-col items-start leading-tight">
                <span>My Courses</span>
                <span className="text-[10px] font-normal text-slate-500">
                  Graph Architect Studio
                </span>
              </span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/content" className={linkClassSimple}>
              <FileText size={18} />
              Content Manager
            </NavLink>
          </li>
          <li>
            <NavLink to="/assignments" className={linkClassSimple}>
              <ClipboardList size={18} />
              Assignments &amp; Labs
            </NavLink>
          </li>
          <li>
            <NavLink to="/ai-settings" className={linkClassSimple}>
              <Settings size={18} />
              AI TA Settings
            </NavLink>
          </li>
          <li>
            <NavLink to="/evaluation" className={linkClassSimple}>
              <CheckSquare size={18} />
              Evaluation Queue
            </NavLink>
          </li>
          <li>
            <NavLink to="/insights" className={linkClassSimple}>
              <BarChart size={18} />
              Student Insights
            </NavLink>
          </li>
          <li>
            <NavLink to="/reports" className={linkClassSimple}>
              <FileBarChart size={18} />
              Reports &amp; Exports
            </NavLink>
          </li>
          <li>
            <NavLink to="/live" className={linkClassSimple}>
              <Video size={18} />
              Live Classroom
            </NavLink>
          </li>
          <li>
            <NavLink to="/certificates" className={linkClassSimple}>
              <Award size={18} />
              Certificates &amp; Credentials
            </NavLink>
          </li>
        </ul>
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-1">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              isActive
                ? "bg-slate-800 text-white"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`
          }
        >
          <User size={18} />
          Profile
        </NavLink>
        <button
          type="button"
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-400 hover:bg-slate-800 hover:text-red-300 transition-colors"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}
