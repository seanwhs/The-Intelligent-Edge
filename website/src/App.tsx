import { BookOpen, Download, Gamepad2, GraduationCap, Home as HomeIcon, LibraryBig, MonitorPlay, ScrollText } from "lucide-react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { AboutPage } from "./pages/About";
import { DownloadsPage } from "./pages/Downloads";
import { GamePage } from "./pages/Game";
import { HomePage } from "./pages/Home";
import { LibraryPage } from "./pages/Library";
import { LiveDemoPage } from "./pages/LiveDemo";
import { MasteryPage } from "./pages/Mastery";
import { ReaderPage } from "./pages/Reader";
import { cn } from "./lib/cn";

const NAV = [
  { to: "/", label: "Home", icon: HomeIcon },
  { to: "/reader", label: "Reader", icon: BookOpen },
  { to: "/live-demo", label: "Live demo", icon: MonitorPlay },
  { to: "/game", label: "Edge City", icon: Gamepad2 },
  { to: "/library", label: "Library", icon: LibraryBig },
  { to: "/mastery", label: "Mastery", icon: GraduationCap },
  { to: "/downloads", label: "Downloads", icon: Download },
  { to: "/about", label: "About", icon: ScrollText },
];

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-ink/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <NavLink to="/" className="text-lg font-bold tracking-tight text-white">
            The Intelligent Edge
            <span className="ml-2 align-middle text-[10px] font-normal uppercase tracking-widest text-accent-bright">
              draft edition
            </span>
          </NavLink>
          <nav aria-label="Primary" className="ml-auto flex flex-wrap gap-1">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm",
                    isActive ? "bg-accent-bright/15 text-accent-bright font-semibold" : "text-slate-300 hover:bg-white/10",
                  )
                }
              >
                <n.icon size={15} aria-hidden />
                <span className="hidden sm:inline">{n.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="no-print border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
        The Intelligent Edge - AI-powered IoT learning ecosystem · MIT (code) · CC BY-SA 4.0 (docs)
      </footer>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout><HomePage /></Layout>} path="/" />
      <Route element={<Layout><ReaderPage /></Layout>} path="/reader" />
      <Route element={<Layout><ReaderPage /></Layout>} path="/reader/:docId" />
      <Route element={<Layout><LiveDemoPage /></Layout>} path="/live-demo" />
      <Route element={<Layout><GamePage /></Layout>} path="/game" />
      <Route element={<Layout><LibraryPage /></Layout>} path="/library" />
      <Route element={<Layout><MasteryPage /></Layout>} path="/mastery" />
      <Route element={<Layout><DownloadsPage /></Layout>} path="/downloads" />
      <Route element={<Layout><AboutPage /></Layout>} path="/about" />
      <Route
        path="*"
        element={
          <Layout>
            <div className="py-24 text-center">
              <p className="text-6xl font-black text-accent-bright">404</p>
              <p className="mt-4 text-slate-300">That route does not exist in this ecosystem.</p>
              <NavLink to="/" className="mt-6 inline-block rounded-lg bg-accent-bright px-4 py-2 font-semibold text-ink">
                Back to the portal home
              </NavLink>
            </div>
          </Layout>
        }
      />
    </Routes>
  );
}

export { Navigate };
