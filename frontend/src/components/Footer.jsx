import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, GraduationCap } from "lucide-react";
import { AITR_INFO } from "../data/acropolisData";

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white">AITR Indore</h3>
                <p className="text-xs text-brand-rose">Acropolis Group of Institutions</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              {AITR_INFO.vision}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Acropolis
                </Link>
              </li>
              <li>
                <Link to="/academics" className="hover:text-white transition-colors">
                  Courses & Departments
                </Link>
              </li>
              <li>
                <Link to="/admissions" className="hover:text-white transition-colors">
                  Admissions Process
                </Link>
              </li>
              <li>
                <Link to="/placements" className="hover:text-white transition-colors">
                  Career Development Cell
                </Link>
              </li>
              <li>
                <Link to="/campus-life" className="hover:text-white transition-colors">
                  Campus & Facilities
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Campus Address */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Campus Location
            </h4>
            <div className="space-y-3 text-sm text-slate-400">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-brand-rose mt-0.5" />
                <span>{AITR_INFO.campusAddress}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-brand-rose" />
                <span className="flex flex-wrap gap-x-1.5">
                  {AITR_INFO.phones.campus.map((num, idx) => (
                    <span key={num}>
                      <a href={`tel:${num}`} className="hover:text-white transition-colors">
                        {num}
                      </a>
                      {idx < AITR_INFO.phones.campus.length - 1 ? " /" : ""}
                    </span>
                  ))}
                </span>
              </p>
            </div>
          </div>

          {/* City Office & Emails */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              City Office & Contact
            </h4>
            <div className="space-y-3 text-sm text-slate-400">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-brand-rose mt-0.5" />
                <span>{AITR_INFO.cityOfficeAddress}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand-rose" />
                <a
                  href={`mailto:${AITR_INFO.emails.admissions}`}
                  className="hover:text-white transition-colors"
                >
                  {AITR_INFO.emails.admissions}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand-rose" />
                <a
                  href={`mailto:${AITR_INFO.emails.general}`}
                  className="hover:text-white transition-colors"
                >
                  {AITR_INFO.emails.general}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {AITR_INFO.name}, Indore. All rights reserved.
          </p>
          <p>
            Powered by Gemini RAG AI Assistant •{" "}
            <a
              href={AITR_INFO.officialWebsite}
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 hover:text-white underline"
            >
              aitr.ac.in
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
