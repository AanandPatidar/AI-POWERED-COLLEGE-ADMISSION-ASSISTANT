import { Phone, Mail, FileCheck2, Info } from "lucide-react";
import { AITR_INFO } from "../data/acropolisData";

export default function AdmissionsPage() {
  return (
    <div>
      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-rose">
            Admissions
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            Admission Process & Guidance
          </h1>
          <p className="mt-4 max-w-2xl text-white/90">
            Information for prospective undergraduate, postgraduate, and diploma applicants at AITR Indore.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blush text-brand-primary mb-4">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Undergraduate Admissions (B.Tech)
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Admissions to B.Tech programmes typically consider national/state-level entrance
              examinations such as <strong>JEE Main</strong> along with 10+2 qualifying marks,
              conducted through centralized counseling (such as <strong>MP DTE counseling</strong>).
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blush text-brand-primary mb-4">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Postgraduate Admissions (M.Tech / MCA)
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Postgraduate admissions consider relevant qualifying scores (such as{" "}
              <strong>GATE</strong> for M.Tech) and graduation percentages as per applicable
              counseling guidelines.
            </p>
          </div>
        </div>

        {/* Important placeholder notice */}
        <div className="rounded-2xl border border-brand-rose/35 bg-brand-blush/60 p-6 flex items-start gap-4">
          <Info className="h-6 w-6 shrink-0 text-brand-primary mt-0.5" />
          <div className="text-sm text-slate-700 leading-relaxed">
            <p className="font-semibold text-brand-primary">
              Fee Structure, Cutoffs & Counseling Dates
            </p>
            <p className="mt-1">
              Exact academic-year fee schedules, scholarship criteria, and MP DTE counseling
              deadlines are published in the official AITR Admission Brochure. Use the{" "}
              <strong>Ask AITR AI</strong> chatbot at the bottom-right to query uploaded brochures,
              or contact the Admissions Cell directly below.
            </p>
          </div>
        </div>

        {/* Admissions Helpline */}
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="font-serif text-2xl font-bold text-slate-900">
            Admissions Cell Helpline
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Admissions Email</p>
              <a
                href={`mailto:${AITR_INFO.emails.admissions}`}
                className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                {AITR_INFO.emails.admissions}
              </a>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Campus Landline</p>
              <p className="mt-1 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-semibold text-slate-800">
                <Phone className="h-4 w-4 text-brand-primary" />
                {AITR_INFO.phones.campus.map((num, idx) => (
                  <span key={num}>
                    <a href={`tel:${num}`} className="hover:text-brand-primary hover:underline">
                      {num}
                    </a>
                    {idx < AITR_INFO.phones.campus.length - 1 ? " /" : ""}
                  </span>
                ))}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">City Office</p>
              <p className="mt-1 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-semibold text-slate-800">
                <Phone className="h-4 w-4 text-brand-primary" />
                {AITR_INFO.phones.cityOffice.map((num, idx) => (
                  <span key={num}>
                    <a href={`tel:${num}`} className="hover:text-brand-primary hover:underline">
                      {num}
                    </a>
                    {idx < AITR_INFO.phones.cityOffice.length - 1 ? " /" : ""}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
