"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Stethoscope,
  Search,
  RefreshCw,
  Loader2,
  KeyRound,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DoctorRow {
  id: string;
  email: string;
  fullName: string;
  clinicName: string;
  tenantId: string | null;
  createdAt: string;
}

function fmt(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Avatar({ name, email }: { name: string; email: string }) {
  return (
    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600/10 to-indigo-600/10 border border-violet-500/10 flex items-center justify-center text-violet-600 text-xs font-bold shrink-0">
      {(name || email).charAt(0).toUpperCase()}
    </div>
  );
}

// ─── Reset Password Modal ─────────────────────────────────────────────────────
function ResetPasswordModal({
  doctor,
  onClose,
}: {
  doctor: DoctorRow;
  onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 transition-all";
  const labelCls = "block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/doctors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: doctor.id, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Something went wrong"); return; }
      setSuccess(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <KeyRound className="size-4 text-violet-500" /> Reset Password
          </h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-slate-500">
            Resetting password for <span className="font-semibold text-slate-700">{doctor.fullName || doctor.email}</span>.
            The doctor will be signed out of all devices.
          </p>

          {success ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 flex items-center gap-2">
              <CheckCircle className="size-4 text-emerald-600 shrink-0" />
              <p className="text-xs text-emerald-700 font-medium">Password reset successfully.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className={labelCls}>New Password *</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  placeholder="••••••••"
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Confirm Password *</label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                  placeholder="••••••••"
                  className={inputCls}
                  required
                />
              </div>
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3">
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-500 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white text-sm font-bold shadow-md shadow-violet-500/20 flex items-center justify-center gap-2 transition-all"
                >
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </form>
          )}

          {success && (
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-500 hover:bg-slate-50 transition-all"
            >
              Close
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Edit Details Modal ───────────────────────────────────────────────────────
function EditDoctorModal({
  doctor,
  onSave,
  onClose,
}: {
  doctor: DoctorRow;
  onSave: () => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState(doctor.email);
  const [fullName, setFullName] = useState(doctor.fullName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 transition-all";
  const labelCls = "block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload: { id: string; email?: string; fullName?: string } = { id: doctor.id };
      if (email !== doctor.email) payload.email = email;
      if (fullName !== doctor.fullName) payload.fullName = fullName;
      const res = await fetch("/api/super-admin/doctors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Something went wrong"); return; }
      onSave();
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <Edit2 className="size-4 text-violet-500" /> Edit Doctor
          </h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className={labelCls}>Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dr. Jane Smith"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="doctor@clinic.com"
              className={inputCls}
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3">
              <p className="text-xs text-red-600">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-500 hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white text-sm font-bold shadow-md shadow-violet-500/20 flex items-center justify-center gap-2 transition-all"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle className="size-4" />}
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Delete Doctor Modal ──────────────────────────────────────────────────────
function DeleteDoctorModal({
  doctor,
  onDeleted,
  onClose,
}: {
  doctor: DoctorRow;
  onDeleted: () => void;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/doctors", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: doctor.id }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Something went wrong"); return; }
      onDeleted();
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="size-4 text-red-500" /> Delete Doctor
          </h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 flex gap-3">
            <Trash2 className="size-4 text-red-500 shrink-0 mt-0.5" />
            <div className="text-xs text-red-700 space-y-1">
              <p className="font-semibold">This action cannot be undone.</p>
              <p>
                The account for <span className="font-semibold">{doctor.fullName || doctor.email}</span> will
                be permanently deleted, including their profile and all sessions.
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3">
              <p className="text-xs text-red-600">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              {loading ? "Deleting..." : "Delete Doctor"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SuperAdminDoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [resetDoctor, setResetDoctor] = useState<DoctorRow | null>(null);
  const [editDoctor, setEditDoctor] = useState<DoctorRow | null>(null);
  const [deleteDoctor, setDeleteDoctor] = useState<DoctorRow | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/super-admin/doctors")
      .then((r) => r.json())
      .then((d: DoctorRow[] | { error: string }) => {
        if (Array.isArray(d)) setDoctors(d);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = doctors.filter((d) => {
    const q = search.toLowerCase();
    return !q || d.fullName.toLowerCase().includes(q) || d.email.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Stethoscope className="size-5 text-violet-500" /> Doctor Accounts
            </h1>
            <p className="mt-0.5 text-[11px] text-slate-500 font-medium">
              {doctors.length} doctor account{doctors.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-800 hover:bg-slate-50 text-xs font-semibold active:scale-[0.97] transition-all"
          >
            <RefreshCw className="size-3" /> Refresh
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 transition-all"
          />
        </div>

        {/* Table */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="size-6 text-violet-600 animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50">
                    {(["Doctor name", "Login email", "Clinic", "Tenant ID", "Created"] as const).map((h) => (
                      <th key={h} className="px-3 py-2 text-left text-[9px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                    <th className="px-3 py-2 text-right text-[9px] font-bold text-slate-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-3 py-10 text-center text-xs text-slate-400 font-medium">
                          No doctor accounts found.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((d, i) => (
                        <motion.tr
                          key={d.id}
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ delay: i * 0.015 }}
                          className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors"
                        >
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2.5">
                              <Avatar name={d.fullName} email={d.email} />
                              <span className="font-semibold text-slate-800">{d.fullName || "—"}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-slate-600 max-w-[160px] truncate text-[11px]">{d.email}</td>
                          <td className="px-3 py-2 text-slate-600 text-[11px]">{d.clinicName}</td>
                          <td className="px-3 py-2 text-slate-400 font-mono text-[10px] max-w-[120px] truncate">{d.tenantId ?? "—"}</td>
                          <td className="px-3 py-2 text-slate-400 font-medium whitespace-nowrap text-[10px]">{fmt(d.createdAt)}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setResetDoctor(d)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-semibold text-slate-600 hover:bg-violet-50 hover:border-violet-200 hover:text-violet-700 transition-all"
                              >
                                <KeyRound className="size-3" /> Reset password
                              </button>
                              <button
                                onClick={() => setEditDoctor(d)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all"
                              >
                                <Edit2 className="size-3" /> Edit
                              </button>
                              <button
                                onClick={() => setDeleteDoctor(d)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-semibold text-slate-600 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all"
                              >
                                <Trash2 className="size-3" /> Delete
                              </button>                            </div>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
          <div className="px-3 py-2 border-t border-slate-200 bg-slate-50/30 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Showing {filtered.length} of {doctors.length} doctor{doctors.length !== 1 ? "s" : ""}</span>
            {search && (
              <button onClick={() => setSearch("")} className="flex items-center gap-1 hover:text-slate-800 transition-colors">
                <X className="size-2.5" /> Clear search
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {resetDoctor && (
          <ResetPasswordModal
            key="reset"
            doctor={resetDoctor}
            onClose={() => setResetDoctor(null)}
          />
        )}
        {editDoctor && (
          <EditDoctorModal
            key="edit"
            doctor={editDoctor}
            onSave={load}
            onClose={() => setEditDoctor(null)}
          />
        )}
        {deleteDoctor && (
          <DeleteDoctorModal
            key="delete"
            doctor={deleteDoctor}
            onDeleted={load}
            onClose={() => setDeleteDoctor(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
