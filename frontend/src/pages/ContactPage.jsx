import { useState } from "react";
import { MapPin, Phone, Mail, Info, AlertCircle } from "lucide-react";
import { AITR_INFO } from "../data/acropolisData";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [draftOpened, setDraftOpened] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setFormError("Please fill in your name, email address, and message.");
      setDraftOpened(false);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Please enter a valid email address.");
      setDraftOpened(false);
      return;
    }

    setFormError("");
    const subject = encodeURIComponent(`AITR Inquiry from ${trimmedName}`);
    const body = encodeURIComponent(
      `Name: ${trimmedName}\nEmail: ${trimmedEmail}\n\nMessage:\n${trimmedMessage}`
    );
    window.location.href = `mailto:${AITR_INFO.emails.admissions}?subject=${subject}&body=${body}`;
    setDraftOpened(true);
  };

  return (
    <div>
      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-rose">
            Get in Touch
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            Contact Acropolis Indore
          </h1>
          <p className="mt-4 max-w-2xl text-white/90">
            Reach out to our Campus or City Office for admissions, academic, or general inquiries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-brand-primary" />
                Campus Address
              </h2>
              <p className="mt-2 text-sm text-slate-600">{AITR_INFO.campusAddress}</p>
              <p className="mt-3 text-sm font-medium text-slate-800 flex flex-wrap items-center gap-x-1.5 gap-y-1">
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

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-brand-primary" />
                City Office
              </h2>
              <p className="mt-2 text-sm text-slate-600">{AITR_INFO.cityOfficeAddress}</p>
              <p className="mt-3 text-sm font-medium text-slate-800 flex flex-wrap items-center gap-x-1.5 gap-y-1">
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

            <div className="rounded-2xl border border-slate-200 bg-brand-blush/50 p-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Mail className="h-5 w-5 text-brand-primary" />
                Official Emails
              </h2>
              <p className="mt-2 text-sm text-slate-700">
                Admissions:{" "}
                <a
                  href={`mailto:${AITR_INFO.emails.admissions}`}
                  className="font-semibold text-brand-primary hover:underline"
                >
                  {AITR_INFO.emails.admissions}
                </a>
              </p>
              <p className="mt-1 text-sm text-slate-700">
                General:{" "}
                <a
                  href={`mailto:${AITR_INFO.emails.general}`}
                  className="font-semibold text-brand-primary hover:underline"
                >
                  {AITR_INFO.emails.general}
                </a>
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="font-serif text-2xl font-bold text-slate-900">
                Send an Inquiry
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Clicking submit opens your default email application with a pre-filled draft
                addressed to <strong>{AITR_INFO.emails.admissions}</strong>. Inquiries are
                not sent or stored automatically from this form.
              </p>

              {formError && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {draftOpened && (
                <div className="mt-4 rounded-xl border border-brand-rose/35 bg-brand-blush/60 p-4 text-sm text-slate-800 flex items-start gap-2.5">
                  <Info className="h-5 w-5 shrink-0 text-brand-primary mt-0.5" />
                  <span>
                    Your default email application should now open with a pre-filled draft
                    to <strong>{AITR_INFO.emails.admissions}</strong>. Please click Send in
                    your email app to complete your inquiry.
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you?"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white hover:bg-brand-crimson transition-colors"
                >
                  Open Email Draft
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
