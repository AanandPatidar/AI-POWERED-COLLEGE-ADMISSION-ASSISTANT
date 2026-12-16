import { useState } from "react";
import { PROGRAMS } from "../data/acropolisData";

const TABS = [
  { id: "undergraduate", label: "Undergraduate (B.Tech / B.Design)" },
  { id: "postgraduate", label: "Postgraduate (M.Tech / MCA)" },
  { id: "diploma", label: "Diploma Programmes" },
];

export default function AcademicsPage() {
  const [activeTab, setActiveTab] = useState("undergraduate");
  const currentList = PROGRAMS[activeTab] || [];

  return (
    <div>
      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-rose">
            Academics & Departments
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            Courses & Programmes
          </h1>
          <p className="mt-4 max-w-2xl text-white/90">
            Explore engineering, technology, computer applications, and design programmes at AITR Indore.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 mb-10">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? "bg-brand-primary text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Programme Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {currentList.map((prog) => (
            <div
              key={prog.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-brand-rose/60 hover:shadow-md transition-all"
            >
              <span className="inline-block rounded-md bg-brand-blush px-2.5 py-1 text-xs font-semibold text-brand-primary">
                {prog.level} • {prog.duration}
              </span>
              <h2 className="mt-3 text-lg font-bold text-slate-900">{prog.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{prog.summary}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-sm text-amber-900">
          <strong>Note on Intake, Syllabus & Faculty Roster:</strong> For exact annual seat intake,
          department-wise faculty directories, and detailed fee structures, please refer to the official
          AITR prospectus or ask our <strong>AITR AI Assistant</strong> (bottom-right) once the latest
          admission PDFs are uploaded.
        </div>
      </section>
    </div>
  );
}
