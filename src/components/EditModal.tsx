import React, { useState } from "react";
import { X, Save, ShieldAlert, Link as LinkIcon, Edit3 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "../types";

interface EditModalProps {
  link: Link | null;
  onClose: () => void;
  onUpdate: (updatedLink: Link) => void;
}

export default function EditModal({ link, onClose, onUpdate }: EditModalProps) {
  if (!link) return null;

  const [longUrl, setLongUrl] = useState(link.longUrl);
  const [shortCode, setShortCode] = useState(link.shortCode);
  const [title, setTitle] = useState(link.title || "");
  const [expiresAt, setExpiresAt] = useState<string>(link.expiresAt || "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!longUrl.trim()) {
      setError("Destination URL (Long URL) is required");
      return;
    }
    if (!shortCode.trim()) {
      setError("Short code is required");
      return;
    }

    setIsSaving(true);
    setError(null);

    // Format expiresAt nicely to ISO or null
    let formattedExpiry = null;
    if (expiresAt) {
      try {
        formattedExpiry = new Date(expiresAt).toISOString();
      } catch (err) {
        // Fallback
        formattedExpiry = null;
      }
    }

    try {
      const userRole = localStorage.getItem("admin_user_role") || "admin";
      const modUser = localStorage.getItem("moderator_username") || "";
      const modPass = localStorage.getItem("moderator_password") || "";

      const response = await fetch(`/api/links/${link.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": userRole,
          "x-moderator-username": modUser,
          "x-moderator-password": modPass
        },
        body: JSON.stringify({
          longUrl,
          shortCode: shortCode.trim(),
          title: title.trim(),
          expiresAt: formattedExpiry
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to edit link settings");
      }

      onUpdate(data);
      onClose();
    } catch (err: any) {
      setError(err.message || "Unable to connect to the server");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div id="edit-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        />

        {/* Modal Box */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden text-slate-850"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 bg-slate-50/50">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Edit3 className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-bold font-display text-slate-800">Edit Short URL</h3>
                <p className="text-xs text-slate-500 mt-0.5">Update your custom alias path or original long destination URL.</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition"
              id="edit-close-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-left">
            {error && (
              <div className="p-3 bg-red-50 border border-red-250 rounded-lg flex items-start space-x-2 text-red-700 text-xs font-sans">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Title Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Link Title (Description / Alias)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. My Facebook Page, YouTube Channel, Portfolio, etc"
                className="w-full bg-slate-50 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition font-sans"
              />
            </div>

            {/* Long URL Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Original Destination URL *</label>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={longUrl}
                  onChange={(e) => setLongUrl(e.target.value)}
                  placeholder="https://example.com/very/long/destination/url"
                  className="w-full bg-slate-50 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition font-sans font-mono text-[13px]"
                />
              </div>
            </div>

            {/* Short Path / Alias Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Custom Short Code (Alias Path) *</label>
              <div className="flex rounded-lg overflow-hidden border border-slate-250 focus-within:border-indigo-500 transition">
                <span className="bg-slate-100 text-slate-550 text-xs font-mono select-none px-3.5 flex items-center justify-center border-r border-slate-250">
                  /r/
                </span>
                <input
                  type="text"
                  required
                  value={shortCode}
                  onChange={(e) => setShortCode(e.target.value)}
                  placeholder="customcode"
                  className="w-full bg-slate-50 focus:bg-white px-4 py-2.5 text-sm font-mono text-indigo-650 focus:outline-none"
                />
              </div>
              <p className="text-[10px] text-slate-450 mt-1 pl-1">English letters, numbers, hyphens, or underscores are allowed.</p>
            </div>

            {/* Optional Expiration UI */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <label className="text-xs font-semibold text-slate-600 block">Link Expiration (Optional)</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExpiresAt("")}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                    !expiresAt
                      ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold"
                      : "bg-white border-slate-250 text-slate-600 hover:bg-slate-50 font-normal"
                  }`}
                >
                  No Expiration (Never)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!expiresAt) {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
                      setExpiresAt(tomorrow.toISOString().slice(0, 16));
                    }
                  }}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                    expiresAt
                      ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold"
                      : "bg-white border-slate-250 text-slate-600 hover:bg-slate-50 font-normal"
                  }`}
                >
                  Set Expiration Date
                </button>
              </div>

              {expiresAt && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="pt-1"
                >
                  <input
                    type="datetime-local"
                    value={expiresAt && expiresAt.includes("T") ? expiresAt.substring(0, 16) : expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none transition font-sans font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 pl-1">
                    Link will turn inactive and show a friendly expired screen after this time.
                  </p>
                </motion.div>
              )}
            </div>

            {/* Buttons */}
            <div className="flex items-center space-x-3 pt-4 border-t border-slate-205">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-250 rounded-lg text-xs font-semibold font-sans transition-colors cursor-pointer"
                id="edit-cancel-btn"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs font-sans shadow-md shadow-indigo-600/10 transition-all disabled:opacity-50 cursor-pointer"
                id="edit-submit-btn"
              >
                {isSaving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
