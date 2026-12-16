import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Briefcase,
  Award,
  CheckCircle2,
  MapPin,
  Sparkles,
} from "lucide-react";
import { AITR_INFO, PROGRAMS, FACILITIES, RECRUITERS } from "../data/acropolisData";

const HERO_IMAGES = [
  "/images/hero/hero-1.jpg",
  "/images/hero/hero-2.jpg",
  "/images/hero/hero-3.jpg",
  "/images/hero/hero-4.jpg",
  "/images/hero/hero-5.jpg",
];

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.45 },
};

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    let timer = null;

    const startTimer = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % HERO_IMAGES.length);
      }, 4500);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      } else {
        startTimer();
      }
    };

    if (!document.hidden) {
      startTimer();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-gradient relative overflow-hidden text-white">
        {/* Background Image Slideshow */}
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          {HERO_IMAGES.map((src, idx) => {
            const isActive = idx === currentSlide;
            return (
              <img
                key={src}
                src={src}
                alt=""
                loading={idx === 0 ? "eager" : "lazy"}
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-[1400ms] ease-out ${
                  isActive ? "opacity-100 scale-105" : "opacity-0 scale-100"
                }`}
              />
            );
          })}
          {/* Brand-tinted readability overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#4b0d24]/90 via-[#811b40]/80 to-[#a52727]/65" />
          <div className="absolute inset-0 bg-black/20" />
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.14),transparent_55%)] pointer-events-none" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white/95 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-brand-rose" />
              Indore, Madhya Pradesh
            </span>
            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              {AITR_INFO.name}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-white/90 sm:text-xl">
              {AITR_INFO.vision}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/academics"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-brand-primary shadow-lg hover:bg-brand-blush transition-colors"
              >
                Explore Programmes
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/admissions"
                className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
              >
                Admissions & Counseling
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Institute at a Glance */}
      <section className="relative -mt-8 z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BookOpen,
              title: "UG, PG & Diploma",
              desc: "B.Tech, B.Design, M.Tech, MCA & Engineering Diplomas",
              to: "/academics",
            },
            {
              icon: Building2,
              title: "Modern Campus",
              desc: "Central Library, AC Auditorium & Departmental Labs",
              to: "/campus-life",
            },
            {
              icon: Briefcase,
              title: "Career Development Cell",
              desc: "Dedicated technical & soft-skills placement training",
              to: "/placements",
            },
            {
              icon: MapPin,
              title: "Manglia Square, Indore",
              desc: "Accessible campus on Bypass Road with city bus routes",
              to: "/contact",
            },
          ].map((card, idx) => (
            <Link key={card.title} to={card.to} className="block">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * idx }}
                className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-md hover:shadow-lg transition-shadow"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blush text-brand-primary">
                  <card.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{card.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
              </motion.div>
            </Link>
          ))}
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-primary">
              About Acropolis
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
              Shaping Industry-Ready Engineers & Innovators
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Acropolis Institute of Technology and Research (AITR), Indore focuses on
              value-based, innovative, and research-oriented education designed to build
              employability, leadership, and entrepreneurial thinking.
            </p>
            <Link
              to="/about"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:text-brand-crimson"
            >
              Read more about AITR <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-7 rounded-3xl bg-brand-blush/70 border border-brand-rose/25 p-8">
            <h3 className="font-serif text-xl font-bold text-brand-primary">
              Our Mission
            </h3>
            <ul className="mt-4 space-y-3.5">
              {AITR_INFO.mission.map((item) => (
                <li key={item} className="flex items-start gap-3 text-slate-700">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-primary mt-0.5" />
                  <span className="text-sm sm:text-base">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </section>

      {/* Programmes Showcase */}
      <section className="bg-slate-50 py-20 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-primary">
                Academics
              </span>
              <h2 className="mt-2 font-serif text-3xl font-bold text-slate-900">
                Programmes Offered
              </h2>
            </div>
            <Link
              to="/academics"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:text-brand-crimson"
            >
              View all UG, PG & Diploma courses <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PROGRAMS.undergraduate.slice(0, 6).map((prog) => (
              <Link key={prog.title} to="/academics" className="block">
                <motion.div
                  {...fadeUp}
                  className="group h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-brand-rose/60 hover:shadow-md transition-all"
                >
                  <span className="inline-block rounded-md bg-brand-blush px-2.5 py-1 text-xs font-semibold text-brand-primary">
                    {prog.level} • {prog.duration}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                    {prog.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {prog.summary}
                  </p>
                </motion.div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Campus Facilities */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-primary">
            Infrastructure
          </span>
          <h2 className="mt-2 font-serif text-3xl font-bold text-slate-900">
            Campus & Facilities
          </h2>
          <p className="mt-3 text-slate-600">
            Designed to support academic rigor, hands-on engineering practice, and vibrant student life.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FACILITIES.map((fac) => (
            <motion.div
              key={fac.title}
              {...fadeUp}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <h3 className="text-lg font-bold text-slate-900">{fac.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {fac.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Placements & Recruiters */}
      <section className="bg-brand-blush/50 border-t border-brand-rose/20 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-brand-primary shadow-sm">
            <Award className="h-3.5 w-3.5" />
            Career Development Cell (CDC)
          </div>
          <h2 className="mt-3 font-serif text-3xl font-bold text-slate-900">
            Our Recruiting Partners
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto">
            Leading IT services, product engineering, and consulting organizations recruit from AITR Indore.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {RECRUITERS.map((company) => (
              <div
                key={company}
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-4 text-sm font-semibold text-slate-700 shadow-sm"
              >
                {company}
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link
              to="/placements"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white hover:bg-brand-crimson transition-colors"
            >
              Explore Placements & CDC <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
