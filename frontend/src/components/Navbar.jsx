import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, Phone, Mail, GraduationCap, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AITR_INFO } from "../data/acropolisData";

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Academics", to: "/academics" },
  { label: "Admissions", to: "/admissions" },
  { label: "Placements", to: "/placements" },
  { label: "Campus Life", to: "/campus-life" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Top Utility Bar (Medicaps-inspired institutional bar) */}
      <div className="bg-brand-dark text-white/90 text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={`tel:${AITR_INFO.phones.campus[0]}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Phone className="h-3.5 w-3.5 text-brand-rose" />
              <span>{AITR_INFO.phones.campus[0]}</span>
            </a>
            <a
              href={`mailto:${AITR_INFO.emails.admissions}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-brand-rose" />
              <span>{AITR_INFO.emails.admissions}</span>
            </a>
          </div>
          <div className="hidden sm:flex items-center gap-4">
            <span className="text-white/75">Manglia Square, Indore (M.P.)</span>
            <a
              href={AITR_INFO.officialWebsite}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand-rose hover:text-white transition-colors"
            >
              Official Portal <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary text-white shadow-md group-hover:bg-brand-crimson transition-colors">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="font-serif text-lg font-bold leading-tight text-slate-900">
                Acropolis Institute
              </p>
              <p className="text-[11px] font-medium tracking-wide uppercase text-brand-primary">
                Technology & Research, Indore
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-brand-blush text-brand-primary font-semibold"
                      : "text-slate-700 hover:text-brand-primary hover:bg-slate-50"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/admissions"
              className="ml-3 rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-crimson transition-colors"
            >
              Admission Inquiry
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden bg-white border-b border-slate-200 shadow-lg"
          >
            <nav className="flex flex-col space-y-1 px-4 py-4">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-2.5 rounded-lg text-sm font-medium ${
                      isActive
                        ? "bg-brand-blush text-brand-primary font-semibold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/admissions"
                onClick={() => setMobileOpen(false)}
                className="mt-2 rounded-lg bg-brand-primary px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Admission Inquiry
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
