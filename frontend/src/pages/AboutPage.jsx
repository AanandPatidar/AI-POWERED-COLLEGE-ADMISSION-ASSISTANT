import { CheckCircle2, MapPin, Phone, Mail } from "lucide-react";
import { AITR_INFO } from "../data/acropolisData";

export default function AboutPage() {
  return (
    <div>
      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-rose">
            Institutional Identity
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            About {AITR_INFO.shortName}
          </h1>
          <p className="mt-4 max-w-2xl text-white/90 leading-relaxed">
            {AITR_INFO.name}, Indore is dedicated to academic excellence, technical
            innovation, and holistic student development.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="font-serif text-2xl font-bold text-brand-primary">Our Vision</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-700">
              “{AITR_INFO.vision}”
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-brand-blush/50 p-8 shadow-sm">
            <h2 className="font-serif text-2xl font-bold text-brand-primary">Our Mission</h2>
            <ul className="mt-4 space-y-3">
              {AITR_INFO.mission.map((item) => (
                <li key={item} className="flex items-start gap-3 text-slate-700">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-primary mt-0.5" />
                  <span className="text-sm sm:text-base">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-brand-primary" />
              Main Campus
            </h3>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {AITR_INFO.campusAddress}
            </p>
            <p className="mt-3 text-sm text-slate-700 flex items-center gap-2">
              <Phone className="h-4 w-4 text-brand-primary" />
              {AITR_INFO.phones.campus.join(" / ")}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-brand-primary" />
              City Office
            </h3>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {AITR_INFO.cityOfficeAddress}
            </p>
            <p className="mt-3 text-sm text-slate-700 flex items-center gap-2">
              <Phone className="h-4 w-4 text-brand-primary" />
              {AITR_INFO.phones.cityOffice.join(" / ")}
            </p>
            <p className="mt-2 text-sm text-slate-700 flex items-center gap-2">
              <Mail className="h-4 w-4 text-brand-primary" />
              {AITR_INFO.emails.general}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
