import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  MessageSquare,
  X,
  Send,
  Trash2,
  Sparkles,
  FileText,
  Bot,
  User,
} from "lucide-react";
import { SUGGESTED_QUESTIONS } from "../data/acropolisData";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const INITIAL_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome to **Acropolis Institute of Technology & Research (AITR), Indore**! I am your AI Admission & Student Assistant. Ask me anything from our uploaded official brochures, admission guidelines, or department documents.",
  sources: [],
};

function FormattedText({ text }) {
  // Lightweight safe formatting for **bold** and bullet lines
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ");
        const cleanLine = isBullet ? trimmed.slice(2) : trimmed;

        const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g).map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={pIdx} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-primary" />
              <span>{parts}</span>
            </div>
          );
        }
        return <p key={idx}>{parts}</p>;
      })}
    </div>
  );
}

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      sources: [],
    };

    const historyForApi = messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: historyForApi,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server responded with ${response.status}`);
      }

      const data = await response.json();
      const botMsg = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: data.answer,
        sources: data.sources || [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: `Sorry, I could not reach the AI assistant right now (${err.message}). Please ensure the backend server is running or contact **admission@acropolis.in**.`,
          sources: [],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-2.5rem)]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.24, ease: "easeOut" }}
            className="mb-3 flex h-[calc(100dvh-5.5rem)] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-1.5rem)] sm:h-[min(1080px,calc(100dvh-7.5rem))] sm:max-h-[calc(100dvh-7.5rem)] sm:w-[min(800px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Chat Header */}
            <div className="hero-gradient shrink-0 flex items-center justify-between px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold leading-tight">
                    AITR Admission Assistant
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Grounded in Official Documents
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear chat"
                  className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close chat"
                  className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-slate-50/70 p-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    msg.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      msg.role === "user"
                        ? "bg-brand-primary text-white"
                        : "bg-brand-blush text-brand-primary border border-brand-rose/30"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <User className="h-3.5 w-3.5" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[82%] break-words rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      msg.role === "user"
                        ? "bg-brand-primary text-white rounded-tr-sm"
                        : "bg-white text-slate-700 border border-slate-200/80 rounded-tl-sm"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    ) : (
                      <FormattedText text={msg.content} />
                    )}

                    {/* Source Citations */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2.5 border-t border-slate-100 pt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Sources
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((src, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-md bg-brand-blush px-2 py-0.5 text-[11px] font-medium text-brand-primary"
                            >
                              <FileText className="h-3 w-3" />
                              {src.filename} · p.{src.page_number}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Suggested Questions (only when conversation just started) */}
              {messages.length === 1 && !isLoading && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Suggested Questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-xl border border-brand-rose/40 bg-white px-3 py-1.5 text-left text-xs font-medium text-brand-primary hover:bg-brand-blush transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-blush text-brand-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-brand-primary [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-brand-primary [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-brand-primary" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 flex items-center gap-2 border-t border-slate-200 bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about admissions, courses, placements..."
                disabled={isLoading}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-primary focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm hover:bg-brand-crimson disabled:opacity-45 transition-colors"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.div
        animate={
          !isOpen && !prefersReducedMotion
            ? { y: [0, -4, 0] }
            : { y: 0 }
        }
        transition={
          !isOpen && !prefersReducedMotion
            ? { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.2 }
        }
        className="relative inline-flex items-center justify-center"
      >
        {/* Expanding & fading outer ring when closed */}
        {!isOpen && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ scale: 1.28, opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#D62839]/65"
          />
        )}

        {/* Subtle continuous glowing pulse around button when closed */}
        {!isOpen && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            animate={{ opacity: [0.35, 0.65, 0.35], scale: [1, 1.06, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -inset-1.5 rounded-full bg-gradient-to-r from-[#6B1028]/45 to-[#D62839]/45 blur-md"
          />
        )}

        <motion.button
          type="button"
          whileHover={prefersReducedMotion ? undefined : { scale: 1.045, y: -1 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          onClick={() => setIsOpen((prev) => !prev)}
          className="relative flex items-center gap-3 rounded-full bg-gradient-to-r from-[#6B1028] via-[#811B40] to-[#D62839] px-6 py-4 text-[15px] font-semibold tracking-wide text-white ring-1 ring-white/25 shadow-[0_12px_28px_-6px_rgba(129,27,64,0.65)] hover:from-[#5E112D] hover:to-[#E03242] hover:shadow-[0_16px_34px_-6px_rgba(214,40,57,0.65)] transition-all duration-300"
          aria-label={isOpen ? "Close AI Admission Chatbot" : "Open AI Admission Chatbot"}
        >
          {isOpen ? (
            <>
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className="hidden sm:inline">Close Assistant</span>
            </>
          ) : (
            <>
              <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6" />
              <span>Ask AITR AI</span>
            </>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
