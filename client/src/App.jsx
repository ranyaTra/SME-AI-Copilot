import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { LayoutDashboard, Bot, Wand2, Menu, X } from "lucide-react";
import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Agent from "./pages/Agent";
import Marketing from "./pages/Marketing";
import "./index.css";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/agent", label: "Sales Agent", icon: Bot },
  { to: "/marketing", label: "Marketing AI", icon: Wand2 },
];

function Sidebar({ open, setOpen }) {
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 h-full w-60 z-30 flex flex-col
          bg-[#0a1628] border-r border-[#1e293b]
          transition-transform duration-300
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0 lg:static lg:z-auto
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-[#1e293b]">
          <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm font-display">P</span>
          </div>
          <div>
            <p className="text-white font-semibold text-sm font-display">PixelCraft</p>
            <p className="text-slate-500 text-xs">Business Suite</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                  isActive
                    ? "bg-sky-500/10 text-sky-400 font-medium"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`
              }
              onClick={() => setOpen(false)}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#1e293b]">
          <p className="text-slate-600 text-xs">Lunar Hack 2.0 · 2026</p>
          <p className="text-slate-700 text-xs">ATIA Club FST</p>
        </div>
      </aside>
    </>
  );
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="flex h-screen bg-[#0f172a] overflow-hidden">
        <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar (mobile) */}
          <header className="lg:hidden flex items-center gap-4 px-4 py-3 border-b border-[#1e293b] bg-[#0a1628]">
            <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-white">
              <Menu size={20} />
            </button>
            <span className="text-white font-display font-semibold text-sm">Smart Business Suite</span>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-y-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/agent" element={<Agent />} />
              <Route path="/marketing" element={<Marketing />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
