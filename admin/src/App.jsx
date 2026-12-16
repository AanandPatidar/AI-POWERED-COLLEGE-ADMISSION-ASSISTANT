import { useState, useEffect, useRef } from "react";
import {
  AlertCircle,
  UploadCloud,
  FileText,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  LogOut,
  Lock,
  Replace,
  RotateCcw,
  Database,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "./lib/supabase";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleString();
}

function AdminLoginScreen({ authError, onClearError }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const displayError = error || authError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setError(
        "Admin Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured."
      );
      return;
    }

    setSubmitting(true);
    setError("");
    onClearError?.();

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(signInError.message);
      }
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary text-white">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">AITR RAG Admin</h1>
            <p className="text-xs text-slate-500">Authorized Knowledge Base Management</p>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              Configure <strong>VITE_SUPABASE_URL</strong> and{" "}
              <strong>VITE_SUPABASE_ANON_KEY</strong> in <code>admin/.env</code> to enable
              admin sign-in.
            </span>
          </div>
        )}

        {displayError && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-start gap-2.5">
            <XCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="admin@acropolis.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-crimson disabled:opacity-50 transition-colors"
          >
            {submitting ? "Signing in..." : "Sign In to Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === "processed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Processed
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 border border-rose-200">
        <XCircle className="h-3.5 w-3.5" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
      <Clock className="h-3.5 w-3.5 animate-spin" />
      Processing
    </span>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = checking session
  const [authError, setAuthError] = useState("");
  const [stats, setStats] = useState({
    total_documents: 0,
    processed_documents: 0,
    failed_documents: 0,
    processing_documents: 0,
    total_chunks: 0,
  });
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [banner, setBanner] = useState(null); // { type: 'success'|'error', text: string }
  const [replacingId, setReplacingId] = useState(null);

  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const authorizedFetch = async (path, options = {}) => {
    let token = session?.access_token;
    if (!token && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    }
    if (!token) {
      throw new Error("Your session has ended. Please sign in again.");
    }

    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);

    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.detail || "Session expired or invalid. Please sign in again.";
      if (supabase) {
        await supabase.auth.signOut();
        setAuthError(msg);
      }
      throw new Error(msg);
    }

    if (res.status === 403 || res.status === 503) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(
        errData.detail ||
        (res.status === 503
          ? "Authentication service temporarily unavailable. Please retry."
          : "Access denied: your account is not authorized as an admin.")
      );
    }

    return res;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, docsRes] = await Promise.all([
        authorizedFetch("/api/admin/stats"),
        authorizedFetch("/api/admin/documents"),
      ]);
      if (!statsRes.ok || !docsRes.ok) {
        const err = await statsRes.json().catch(() => ({}));
        throw new Error(err.detail || "Unable to connect to backend API.");
      }
      const statsData = await statsRes.json();
      const docsData = await docsRes.json();
      setStats(statsData);
      setDocuments(docsData.documents || []);
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.access_token) {
      fetchData();
    }
  }, [session?.access_token]);

  useEffect(() => {
    const hasActive = documents.some(
      (d) => d.processing_status === "processing" || d.processing_status === "pending"
    );
    if (!session?.access_token || !hasActive) return;

    const timer = setInterval(() => {
      fetchData();
    }, 2500);
    return () => clearInterval(timer);
  }, [session?.access_token, documents]);

  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) =>
      f.name.toLowerCase().endsWith(".pdf")
    );
    if (files.length === 0) {
      setBanner({ type: "error", text: "Please select valid .pdf files only." });
      return;
    }

    setUploading(true);
    setBanner(null);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const res = await authorizedFetch("/api/admin/documents/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Upload failed.");
      }

      const uploadedDocs = data.documents || [];
      setBanner({
        type: "success",
        text: `Uploaded ${uploadedDocs.length} PDF(s). Rate-limited embedding generation is running in the background—progress updates automatically.`,
      });
      await fetchData();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleReplaceTrigger = (docId) => {
    setReplacingId(docId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !replacingId) return;

    setUploading(true);
    setBanner(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await authorizedFetch(
        `/api/admin/documents/${replacingId}/replace`,
        {
          method: "PUT",
          body: formData,
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Replace failed.");
      }
      setBanner({
        type: "success",
        text: `Replacing '${file.name}'. Rate-limited embedding generation is running in the background.`,
      });
      await fetchData();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUploading(false);
      setReplacingId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = "";
    }
  };

  const handleResume = async (doc) => {
    setBanner(null);
    try {
      const res = await authorizedFetch(`/api/admin/documents/${doc.id}/resume`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Resume failed.");
      }
      setBanner({
        type: "success",
        text: `Resuming '${doc.filename}' from ${doc.chunk_count ?? 0} saved chunk(s).`,
      });
      await fetchData();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleDelete = async (doc) => {
    if (
      !window.confirm(
        `Delete '${doc.filename}'? This will permanently remove the PDF, its chunks, and its embeddings from the chatbot.`
      )
    ) {
      return;
    }

    setBanner(null);
    try {
      const res = await authorizedFetch(`/api/admin/documents/${doc.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Delete failed.");
      }
      setBanner({
        type: "success",
        text: `Deleted '${doc.filename}' and removed its vectors from the knowledge base.`,
      });
      await fetchData();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    }
  };

  const handleLogout = async () => {
    setBanner(null);
    setDocuments([]);
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  if (session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-600">
        Checking admin session...
      </div>
    );
  }

  if (!session) {
    return (
      <AdminLoginScreen
        authError={authError}
        onClearError={() => setAuthError("")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="bg-brand-dark text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-rose-300" />
            <div>
              <h1 className="text-lg font-bold">AITR Knowledge Base Admin</h1>
              <p className="text-xs text-white/75">
                PDF Ingestion & pgvector Management
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-white/80">
              {session.user?.email}
            </span>
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Status Banner */}
        {banner && (
          <div
            className={`rounded-xl border p-4 text-sm flex items-center justify-between ${banner.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Documents", value: stats.total_documents, color: "text-slate-900" },
            { label: "Successfully Processed", value: stats.processed_documents, color: "text-emerald-600" },
            { label: "Failed Documents", value: stats.failed_documents, color: "text-rose-600" },
            { label: "Indexed Vector Chunks", value: stats.total_chunks, color: "text-brand-primary" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {stat.label}
              </p>
              <p className={`mt-2 text-3xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Upload Dropzone */}
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
          <UploadCloud className="mx-auto h-10 w-10 text-brand-primary" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Upload Official College PDFs
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select one or multiple PDFs (brochures, admission rules, fee circulars, placement
            reports). Text extraction, chunking, and Gemini embeddings run automatically.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(e) => handleUploadFiles(e.target.files)}
            className="hidden"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleReplaceFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-crimson disabled:opacity-50 transition-colors"
          >
            <UploadCloud className="h-4 w-4" />
            {uploading ? "Processing PDF(s)..." : "Select PDF Files to Upload"}
          </button>
        </div>

        {/* Documents Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Uploaded Documents ({documents.length})
            </h2>
          </div>

          {documents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No PDFs uploaded yet. Upload your first Acropolis PDF above to populate the
              RAG chatbot knowledge base.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5">Filename</th>
                    <th className="px-6 py-3.5">Size</th>
                    <th className="px-6 py-3.5">Uploaded</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Chunks</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-brand-primary" />
                          <div>
                            <p className="font-medium text-slate-900">{doc.filename}</p>
                            {doc.error_message && (
                              <p className="text-xs text-rose-600 mt-0.5 max-w-md">
                                {doc.error_message}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatBytes(doc.file_size)}
                      </td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {formatDate(doc.upload_timestamp)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1.5">
                          <StatusBadge status={doc.processing_status} />
                          {doc.progress?.retry_status && (
                            <p className="text-[11px] text-amber-700 max-w-xs">
                              {doc.progress.retry_status}
                            </p>
                          )}
                          {doc.processing_status === "processing" &&
                            doc.progress?.total_chunks > 0 && (
                              <div className="w-36">
                                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                                  <div
                                    className="h-full bg-brand-primary transition-all duration-300"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.round(
                                          ((doc.progress.completed_chunks || 0) /
                                            doc.progress.total_chunks) *
                                          100
                                        )
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-700 font-medium">
                        {doc.progress?.total_chunks > 0 ? (
                          <div>
                            <span>
                              {doc.progress.completed_chunks ?? doc.chunk_count ?? 0} /{" "}
                              {doc.progress.total_chunks}
                            </span>
                            {doc.progress.failed_chunks > 0 && (
                              <p className="text-[11px] text-rose-600 font-normal">
                                {doc.progress.failed_chunks} remaining
                              </p>
                            )}
                          </div>
                        ) : (
                          doc.chunk_count ?? 0
                        )}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap space-x-2">
                        {doc.processing_status === "failed" && (
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => handleResume(doc)}
                            title="Resume remaining chunks"
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Resume
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => handleReplaceTrigger(doc.id)}
                          title="Replace PDF"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Replace className="h-3.5 w-3.5" />
                          Replace
                        </button>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => handleDelete(doc)}
                          title="Delete PDF"
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
