import { FACILITIES } from "../data/acropolisData";

export default function CampusLifePage() {
  return (
    <div>
      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-rose">
            Infrastructure & Student Life
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            Campus & Facilities
          </h1>
          <p className="mt-4 max-w-2xl text-white/90">
            Explore AITR’s learning spaces, central library, laboratories, auditoriums, sports,
            and student support infrastructure.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FACILITIES.map((fac) => (
            <div
              key={fac.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-brand-rose/60 hover:shadow-md transition-all"
            >
              <h2 className="text-lg font-bold text-brand-primary">{fac.title}</h2>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                {fac.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
