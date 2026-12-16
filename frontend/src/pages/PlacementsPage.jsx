import { Briefcase, Award, Building2 } from "lucide-react";
import { RECRUITERS } from "../data/acropolisData";

export default function PlacementsPage() {
  return (
    <div>
      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-rose">
            Career Development Cell
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            Placements & Industry Connect
          </h1>
          <p className="mt-4 max-w-2xl text-white/90">
            Bridging academic learning with corporate expectations through structured technical
            training, aptitude coaching, and mock interviews.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Briefcase className="h-6 w-6 text-brand-primary" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Career Development Cell (CDC)
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Dedicated cell coordinating campus drives, industry-academia interactions, and
              student readiness programmes.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Award className="h-6 w-6 text-brand-primary" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Technical & Soft-Skills Training
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Regular workshops on coding, communication skills, group discussions, and
              pre-placement mock interviews.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Building2 className="h-6 w-6 text-brand-primary" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Annual Placement Report
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              [Exact year-wise package figures and offer counts can be queried via the AITR AI
              Assistant once the official Placement Report PDF is uploaded.]
            </p>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-bold text-slate-900 mb-6">
            Key Recruiting Organizations
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {RECRUITERS.map((company) => (
              <div
                key={company}
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-5 text-sm font-semibold text-slate-800 shadow-sm"
              >
                {company}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
