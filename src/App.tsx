import React, { useEffect, useState } from "react";
import { 
  Link as LinkIcon, 
  ExternalLink, 
  Copy, 
  Check, 
  Trash2, 
  Edit3, 
  BarChart3, 
  Flame, 
  Calendar, 
  Search, 
  Plus, 
  User, 
  Crown, 
  RefreshCw, 
  TrendingUp, 
  CheckCircle, 
  Sparkles,
  Zap, 
  AlertTriangle 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "./types";
import StatsModal from "./components/StatsModal";
import EditModal from "./components/EditModal";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export default function App() {
  const [links, setLinks] = useState<Link[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Create Link fields
  const [longUrl, setLongUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modals state
  const [editingLink, setEditingLink] = useState<Link | null>(null);
  const [selectedStatsLink, setSelectedStatsLink] = useState<Link | null>(null);

  // Toasts state
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Clipboard copy temporary state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Role-based authorization state (admin or moderator)
  const [userRole, setUserRole] = useState<"admin" | "moderator">(() => {
    return (localStorage.getItem("admin_user_role") as any) || "admin";
  });

  // Moderator lists & credentials management state
  const [moderators, setModerators] = useState<any[]>([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Creating new moderator fields
  const [newModUsername, setNewModUsername] = useState("");
  const [newModPassword, setNewModPassword] = useState("");
  const [modActionLoading, setModActionLoading] = useState(false);

  const handleRoleChange = async (role: "admin" | "moderator") => {
    if (role === "admin") {
      setUserRole("admin");
      localStorage.setItem("admin_user_role", "admin");
      addToast("Switched mode: Administrator (Full read, design, & destroy permissions)", "info");
    } else {
      const savedUser = localStorage.getItem("moderator_username");
      const savedPass = localStorage.getItem("moderator_password");
      if (savedUser && savedPass) {
        setUserRole("moderator");
        localStorage.setItem("admin_user_role", "moderator");
        addToast(`Resumed session: logged in as Moderator "${savedUser}"`, "success");
      } else {
        setLoginUsername("");
        setLoginPassword("");
        setLoginError(null);
        setShowLoginModal(true);
      }
    }
  };

  const handleLogoutModerator = () => {
    localStorage.removeItem("moderator_username");
    localStorage.removeItem("moderator_password");
    setUserRole("admin");
    localStorage.setItem("admin_user_role", "admin");
    addToast("Logged out of Moderator session. Reverted to Admin view.", "info");
  };

  // Expiration selection for new link creation
  const [expiryOption, setExpiryOption] = useState<"never" | "10m" | "1h" | "1d" | "7d" | "30d" | "custom">("never");
  const [customExpiryDate, setCustomExpiryDate] = useState("");

  // Filters and Sorting
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "expired">("all");
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "clicks_desc" | "clicks_asc">("date_desc");

  // Load links from backend API
  const fetchLinks = async () => {
    try {
      const modUser = localStorage.getItem("moderator_username") || "";
      const modPass = localStorage.getItem("moderator_password") || "";
      const response = await fetch("/api/links", {
        headers: {
          "x-user-role": userRole,
          "x-moderator-username": modUser,
          "x-moderator-password": modPass
        }
      });
      if (response.ok) {
        const data = await response.json();
        setLinks(data);
      }
    } catch (err) {
      console.error("Failed to load links from API:", err);
      addToast("Failed to load links from the server!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Load moderators list if role is admin
  const fetchModerators = async () => {
    if (userRole !== "admin") return;
    try {
      const response = await fetch("/api/admin/moderators", {
        headers: {
          "x-user-role": "admin"
        }
      });
      if (response.ok) {
        const data = await response.json();
        setModerators(data);
      }
    } catch (err) {
      console.error("Failed to load moderators:", err);
    }
  };

  useEffect(() => {
    fetchLinks();
    if (userRole === "admin") {
      fetchModerators();
    }
  }, [userRole]);

  // Helper to add notification toasts
  const addToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Submit new short link (Publishing)
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!longUrl.trim()) {
      setFormError("Please enter a destination URL!");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    let expiresAt: string | undefined = undefined;
    if (expiryOption !== "never") {
      const now = Date.now();
      if (expiryOption === "10m") {
        expiresAt = new Date(now + 10 * 60 * 1000).toISOString();
      } else if (expiryOption === "1h") {
        expiresAt = new Date(now + 60 * 60 * 1050).toISOString();
      } else if (expiryOption === "1d") {
        expiresAt = new Date(now + 24 * 60 * 60 * 1000).toISOString();
      } else if (expiryOption === "7d") {
        expiresAt = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
      } else if (expiryOption === "30d") {
        expiresAt = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
      } else if (expiryOption === "custom" && customExpiryDate) {
        try {
          expiresAt = new Date(customExpiryDate).toISOString();
        } catch (_) {
          expiresAt = undefined;
        }
      }
    }

    try {
      const modUser = localStorage.getItem("moderator_username") || "";
      const modPass = localStorage.getItem("moderator_password") || "";
      const response = await fetch("/api/links", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": userRole,
          "x-moderator-username": modUser,
          "x-moderator-password": modPass
        },
        body: JSON.stringify({
          longUrl,
          customAlias: customAlias.trim() || undefined,
          title: customTitle.trim() || undefined,
          expiresAt
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create short link");
      }

      setLinks(prev => [data, ...prev]);
      setLongUrl("");
      setCustomAlias("");
      setCustomTitle("");
      setExpiryOption("never");
      setCustomExpiryDate("");
      addToast("Short link created and published successfully!", "success");
    } catch (err: any) {
      setFormError(err.message || "Server error occurred, please try again");
      addToast(err.message || "Could not create short link", "error");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Link (Admin Only)
  const handleDelete = async (id: string) => {
    if (userRole === "moderator") {
      addToast("Access Denied: As a Moderator, you can edit and publish, but deleting links requires Admin privileges.", "error");
      return;
    }

    if (!confirm("Are you sure you want to permanently delete this link?")) return;

    try {
      const modUser = localStorage.getItem("moderator_username") || "";
      const modPass = localStorage.getItem("moderator_password") || "";
      const response = await fetch(`/api/links/${id}`, {
        method: "DELETE",
        headers: {
          "x-user-role": userRole,
          "x-moderator-username": modUser,
          "x-moderator-password": modPass
        }
      });

      if (response.ok) {
        setLinks(prev => prev.filter(l => l.id !== id));
        addToast("Link deleted successfully", "success");
      } else {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete link");
      }
    } catch (err: any) {
      addToast(err.message || "Failed to delete the link!", "error");
    }
  };

  // Handle edit modals update
  const handleLinkUpdated = (updatedLink: Link) => {
    setLinks(prev => prev.map(l => l.id === updatedLink.id ? updatedLink : l));
    addToast("Link updated successfully!", "success");
  };

  // Safe clipboard copy
  const handleCopy = (link: Link) => {
    const fullShortUrl = window.location.origin + "/r/" + link.shortCode;
    navigator.clipboard.writeText(fullShortUrl);
    setCopiedId(link.id);
    addToast("Copied short URL to clipboard!", "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // === CLIENT SIDE MODERATOR MANAGE CRUD TRIGGER ===
  const handleCreateModerator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModUsername.trim() || !newModPassword.trim()) {
      addToast("Please enter username and password to create a moderator", "error");
      return;
    }

    setModActionLoading(true);
    try {
      const response = await fetch("/api/admin/moderators", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": "admin"
        },
        body: JSON.stringify({
          username: newModUsername.trim(),
          password: newModPassword.trim()
        })
      });

      const data = await response.json();
      if (response.ok) {
        setModerators(prev => [data, ...prev]);
        setNewModUsername("");
        setNewModPassword("");
        addToast(`Moderator account "${data.username}" successfully created!`, "success");
      } else {
        addToast(data.error || "Failed to create moderator account.", "error");
      }
    } catch (err) {
      addToast("Failed to connect to backend service.", "error");
    } finally {
      setModActionLoading(false);
    }
  };

  const handleDeleteModerator = async (id: string, username: string) => {
    if (!confirm(`Are you sure you want to delete Moderator account "${username}"? They will lose all access immediately.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/moderators/${id}`, {
        method: "DELETE",
        headers: {
          "x-user-role": "admin"
        }
      });

      const data = await response.json();
      if (response.ok) {
        setModerators(prev => prev.filter(m => m.id !== id));
        addToast(`Moderator "${username}" access has been permanently revoked!`, "success");
        
        // If the current moderator is logged in as this user, revoke immediately
        const savedUser = localStorage.getItem("moderator_username");
        if (savedUser && savedUser.toLowerCase() === username.toLowerCase()) {
          handleLogoutModerator();
        }
      } else {
        addToast(data.error || "Failed to revoke accessibility", "error");
      }
    } catch (err) {
      addToast("Connection error while trying to update access.", "error");
    }
  };

  // Calculations for membership and metadata
  const totalClicksAll = links.reduce((sum, link) => sum + (link.clicks || 0), 0);
  const activeLinksCount = links.length;
  
  // Bengali number converter helper
  const toBengaliNumber = (num: number): string => {
    const digits: { [key: string]: string } = {
      '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
      '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
    };
    return num.toString().split('').map(d => digits[d] || d).join('');
  };

  // Filters and sorts shortened links dynamically
  const filteredLinks = links
    .filter(link => {
      // 1. Text Search query filter
      const q = searchQuery.toLowerCase().trim();
      const matchesTitle = link.title?.toLowerCase().includes(q) || false;
      const matchesLongUrl = link.longUrl.toLowerCase().includes(q);
      const matchesCode = link.shortCode.toLowerCase().includes(q);
      const matchesText = !q || matchesTitle || matchesLongUrl || matchesCode;

      // 2. Status filter
      const isExpired = !!(link.expiresAt && new Date() > new Date(link.expiresAt));
      const matchesStatus = 
        statusFilter === "all" ||
        (statusFilter === "active" && !isExpired) ||
        (statusFilter === "expired" && isExpired);

      return matchesText && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === "date_desc") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "date_asc") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "clicks_desc") {
        return (b.clicks || 0) - (a.clicks || 0);
      }
      if (sortBy === "clicks_asc") {
        return (a.clicks || 0) - (b.clicks || 0);
      }
      return 0;
    });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 selection:bg-indigo-500 selection:text-white px-4 py-8 md:py-12 relative overflow-hidden">
      
      {/* Background Decorative Accents */}
      <div className="absolute top-0 right-0 w-[450px] h-[300px] rounded-full bg-indigo-50 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[5%] left-[2%] w-[400px] h-[350px] rounded-full bg-slate-200/40 blur-[140px] pointer-events-none" />

      {/* Main dashboard view container */}
      <div className="max-w-4xl mx-auto space-y-6 relative z-10">
        
        {/* Navigation Bar / Dashboard Header */}
        <div id="dashboard-navbar" className="bg-white border border-slate-200 rounded-xl p-5 md:p-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/15">
              <LinkIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold font-display tracking-tight text-slate-800 flex items-center gap-2">
                ShortLink Pro <span className="text-[10px] uppercase bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold px-2 py-0.5 rounded-full font-mono">Premium</span>
              </h1>
              <p className="text-xs text-slate-500 mt-1 font-sans">
                Instantly shorten URLs, edit custom destinations, and track detailed visitor analytics.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-full flex items-center gap-1 font-sans">
              <Sparkles className="w-3.5 h-3.5 text-emerald-650" /> System Live
            </span>
          </div>
        </div>

        {/* Dashboard Status Cards Grid - Matches screenshot design inside light theme */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Card 1: User Account & Admin Toggle */}
          <div className="bg-white border border-slate-200 p-4.5 rounded-xl flex flex-col justify-between shadow-xs text-left min-h-[125px]">
            <div className="flex items-center space-x-3.5">
              <div className="p-3 bg-pink-50 text-pink-600 rounded-xl relative">
                <User className="w-5 h-5" />
                <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold border-2 border-white text-white ${userRole === "admin" ? "bg-indigo-600" : "bg-sky-500"}`}>
                  {userRole === "admin" ? "A" : "M"}
                </span>
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Profile & Role</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {userRole === "admin" ? (
                    <>
                      <span className="text-sm font-bold text-slate-800 font-sans">prodipudoy</span>
                      <span className="text-[9px] font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-120 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-sans tracking-wide">
                        <Crown className="w-2.5 h-2.5 text-amber-500 fill-amber-500/10 shrink-0" /> Admin
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-slate-800 font-sans break-all">{localStorage.getItem("moderator_username") || "Moderator"}</span>
                      <span className="text-[9px] font-extrabold text-sky-700 bg-sky-50 border border-sky-100 px-1.5 py-0.5 rounded font-sans tracking-wide">
                        Staff Mod
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 font-sans">
                  {userRole === "admin" ? "Administrator Access" : "Restricted Deletions"}
                </p>
              </div>
            </div>
 
            {/* Quick role toggles footer */}
            <div className="mt-3 pt-2.5 border-t border-slate-100/80 flex items-center justify-between gap-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-450 font-sans">Role State:</span>
              <div className="flex items-center space-x-1.5">
                {userRole === "moderator" ? (
                  <button
                    onClick={handleLogoutModerator}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-all"
                  >
                    Logout Mod
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleRoleChange("admin")}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded border transition-all cursor-pointer ${
                        userRole === "admin"
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600 font-normal"
                      }`}
                    >
                      Admin
                    </button>
                    <button
                      onClick={() => handleRoleChange("moderator")}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-white hover:bg-slate-50 border-slate-200 text-slate-600 font-normal transition-all cursor-pointer"
                    >
                      Moderator Log in
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Expiration */}
          <div className="bg-white border border-slate-200 p-4.5 rounded-xl flex items-center space-x-3.5 shadow-xs text-left">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Expiration Date</p>
              <h3 className="text-sm font-bold text-slate-800 mt-0.5 font-sans">
                May 08, 2036
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Lifetime Subscription</p>
            </div>
          </div>

          {/* Card 3: Storage Limit bar */}
          <div className="bg-white border border-slate-200 p-4.5 rounded-xl flex flex-col justify-center shadow-xs text-left">
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-indigo-600" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-sans">Link Quota</span>
              </div>
              <span className="text-xs font-mono font-bold text-indigo-600">
                {activeLinksCount} / 100
              </span>
            </div>
            {/* Limit Progress bar */}
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div 
                style={{ width: `${Math.min(activeLinksCount, 100)}%` }}
                className="bg-indigo-600 h-full rounded-full transition-all duration-550"
              />
            </div>
            <p className="text-[9px] text-slate-400 mt-1.5">Total clicks accumulated: <span className="text-slate-800 font-mono font-bold">{totalClicksAll.toLocaleString()}</span> clicks.</p>
          </div>

        </div>

        {/* Create Short Link Form Panel */}
        <div id="create-card" className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
          
          <div className="flex items-center space-x-2.5 mb-5 select-none">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-md font-semibold text-slate-800 font-sans">Create Short Link <span className="text-xs text-slate-400 font-normal">(Instant Shortener)</span></h2>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            
            {/* Input layout matches Light layout exactly */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              
              {/* TargetURL input */}
              <div className="md:col-span-6 relative">
                <input
                  type="text"
                  required
                  value={longUrl}
                  onChange={(e) => {
                    setLongUrl(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Paste URL here (e.g., https://example.com/very-long-link)"
                  className="w-full bg-slate-50 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-sans font-medium"
                />
              </div>

              {/* Alias input */}
              <div className="md:col-span-3 relative">
                <input
                  type="text"
                  value={customAlias}
                  onChange={(e) => {
                    setCustomAlias(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""));
                    if (formError) setFormError(null);
                  }}
                  placeholder="Alias (optional)"
                  className="w-full bg-slate-50 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg px-4 py-3 text-sm text-indigo-600 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                />
              </div>

              {/* Shorten Action Button */}
              <button
                type="submit"
                disabled={submitting}
                className="md:col-span-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-semibold px-6 py-3 rounded-lg text-sm transition-all shadow-md shadow-indigo-600/10 flex items-center justify-center space-x-1.5 cursor-pointer disabled:cursor-not-allowed"
                id="shorten-btn"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <>
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>Shorten</span>
                  </>
                )}
              </button>

            </div>

            {/* Title / Description helper input */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-12">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Add a custom title or description for your link (optional)"
                  className="w-full bg-slate-50/70 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg px-4 py-2.5 text-xs text-slate-650 placeholder-slate-400 focus:outline-none transition-all font-sans"
                />
              </div>
            </div>

            {/* Optional Expiration Configuration */}
            <div className="pt-2 border-t border-slate-100 space-y-2 text-left">
              <div className="flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span className="text-xs font-semibold text-slate-600 font-sans">Set Expiration Limit</span>
              </div>
              
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "never", label: "Never (Infinite)" },
                  { value: "10m", label: "10 Mins" },
                  { value: "1h", label: "1 Hour" },
                  { value: "1d", label: "1 Day" },
                  { value: "7d", label: "1 Week" },
                  { value: "custom", label: "Custom Expiry" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setExpiryOption(opt.value as any);
                      if (opt.value === "custom" && !customExpiryDate) {
                        const tomorrow = new Date();
                        tomorrow.setDate(tomorrow.getDate() + 1);
                        tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
                        setCustomExpiryDate(tomorrow.toISOString().slice(0, 16));
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-sans font-medium transition-all border cursor-pointer ${
                      expiryOption === opt.value
                        ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold"
                        : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {expiryOption === "custom" && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-1 max-w-xs"
                >
                  <input
                    type="datetime-local"
                    value={customExpiryDate}
                    onChange={(e) => setCustomExpiryDate(e.target.value)}
                    required={expiryOption === "custom"}
                    className="w-full bg-slate-50 border border-slate-250 focus:border-indigo-500 focus:bg-white rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none transition font-sans font-mono"
                  />
                </motion.div>
              )}
            </div>

            {/* Error alerts block */}
            {formError && (
              <motion.div 
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2.5 text-xs text-red-700 font-sans"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </motion.div>
            )}

          </form>

        </div>

        {/* Admin Moderator Management Console - Fully styled for Light Mode */}
        {userRole === "admin" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <User className="w-5 h-5 shrink-0" />
                </div>
                <div>
                  <h2 className="text-md font-semibold text-slate-800 font-sans">Staff & Moderators Center</h2>
                  <p className="text-[11px] text-slate-400">Create, suspend, and manage credentials for your link curators.</p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-650 px-2.5 py-1 rounded-md font-mono self-start sm:self-auto">
                Admin Control
              </span>
            </div>

            {/* Form to create Moderator Credentials */}
            <form onSubmit={handleCreateModerator} className="bg-slate-50 border border-slate-200/80 rounded-xl p-4.5 space-y-4">
              <div className="text-xs font-bold text-slate-700 font-sans flex items-center space-x-1">
                <span>➕ Create Moderator Credentials</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-4 relative">
                  <span className="absolute left-3 top-2.5 text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">User</span>
                  <input
                    type="text"
                    required
                    value={newModUsername}
                    onChange={(e) => setNewModUsername(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))}
                    placeholder="moderator_name"
                    className="w-full bg-white border border-slate-250 rounded-lg pl-14 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-all font-sans font-medium"
                  />
                </div>

                <div className="md:col-span-4 relative">
                  <span className="absolute left-3 top-2.5 text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">Pass</span>
                  <input
                    type="text"
                    required
                    value={newModPassword}
                    onChange={(e) => setNewModPassword(e.target.value.trim())}
                    placeholder="password123"
                    className="w-full bg-white border border-slate-250 rounded-lg pl-14 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-all font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={modActionLoading}
                  className="md:col-span-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-semibold rounded-lg text-xs transition-all shadow-xs flex items-center justify-center space-x-1 cursor-pointer min-h-[34px]"
                >
                  {modActionLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create Moderator</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Moderator usernames are simple alphanumeric tags. Once created, staff can select the <strong>Moderator Log in</strong> state on their client card and sign in with these credentials.
              </p>
            </form>

            {/* List of current Active Moderators */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">Active Staff Moderators ({moderators.length})</h3>
              
              {moderators.length === 0 ? (
                <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400 font-sans">
                  No moderator credentials created yet. Fill out the fields above to deploy a staff curator.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                  {moderators.map((mod) => (
                    <div key={mod.id} className="bg-white border border-slate-150 rounded-lg p-3 flex items-center justify-between gap-3 shadow-2xs hover:border-slate-300 transition-all text-sm select-none">
                      <div className="flex items-center space-x-2.5 overflow-hidden">
                        <div className="p-2 bg-slate-50 text-slate-500 rounded-md shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="overflow-hidden">
                          <h4 className="font-bold text-xs text-slate-755 font-sans truncate">{mod.username}</h4>
                          <span className="text-[10px] text-slate-405 font-mono block">Pass: <span className="text-indigo-600 font-semibold">{mod.passwordConf}</span></span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteModerator(mod.id, mod.username)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-md transition-all cursor-pointer shrink-0"
                        title="Delete and revoke credentials"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Shortened URL List Section */}
        <div className="space-y-4">
          
          {/* Section heading search banner */}
          <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-sm select-none space-y-4">
            
            {/* Header row */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-2.5">
                <span className="text-slate-800 text-sm font-bold font-sans">Shortened Links Inventory</span>
                <span className="text-[11px] font-sans font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">
                  Count: {filteredLinks.length}
                </span>
              </div>

              {/* Live Search Tool */}
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-3.5 top-3 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, original URL or code..."
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-lg pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all font-sans"
                />
              </div>
            </div>

            {/* Filter and Sort Sub-Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-3.5 border-t border-slate-100">
              
              {/* Status Filters */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-sans mr-1">Status:</span>
                {[
                  { value: "all", label: "All Links" },
                  { value: "active", label: "Active" },
                  { value: "expired", label: "Expired" },
                ].map((status) => {
                  const isActiveOption = statusFilter === status.value;
                  return (
                    <button
                      key={status.value}
                      onClick={() => setStatusFilter(status.value as any)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold font-sans border transition-all cursor-pointer whitespace-nowrap ${
                        isActiveOption
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-xs shadow-indigo-600/10"
                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-650"
                      }`}
                    >
                      {status.label}
                    </button>
                  );
                })}
              </div>

              {/* Sort By controls dropdown */}
              <div className="flex items-center space-x-1.5 self-start sm:self-auto shrink-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-sans whitespace-nowrap">Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-sans text-slate-705 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold"
                >
                  <option value="date_desc">Newest First</option>
                  <option value="date_asc">Oldest First</option>
                  <option value="clicks_desc">Most Visited</option>
                  <option value="clicks_asc">Least Visited</option>
                </select>
              </div>

            </div>

          </div>

          {/* Links list content loader wrapper */}
          {isLoading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
              <p className="text-xs text-slate-500 font-sans">Loading links from secure database...</p>
            </div>
          ) : filteredLinks.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-slate-250 rounded-xl bg-white shadow-xs">
              <LinkIcon className="w-12 h-12 text-slate-350 mx-auto stroke-[1.2] mb-3" />
              <h3 className="text-sm font-semibold text-slate-650 font-sans">No links found</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto font-sans">
                {searchQuery || statusFilter !== "all" ? "No shortened links match your current filters." : "You haven't shortened any URLs yet! Create your first one above."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {filteredLinks.map((link) => {
                  const clickCount = link.clicks || 0;
                  const shortUrlFull = window.location.origin + "/r/" + link.shortCode;
                  const isExpired = !!(link.expiresAt && new Date() > new Date(link.expiresAt));

                  return (
                    <motion.div
                      key={link.id}
                      initial={{ opacity: 0, y: 7 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      layout
                      className={`bg-white border ${isExpired ? "border-slate-200/60 bg-slate-50/20 opacity-80 hover:opacity-100" : "border-slate-200 hover:border-indigo-300"} transition-all p-4.5 md:p-5 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-xs group`}
                    >
                      
                      {/* Left: Metadata info */}
                      <div className="space-y-2 max-w-[70%] text-left">
                        
                        {/* Title and Status Tags */}
                        <div className="flex flex-wrap items-center gap-2">
                          {link.title ? (
                            <h4 className="text-sm font-semibold text-slate-850 truncate max-w-[280px] md:max-w-md font-sans flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                              {link.title}
                            </h4>
                          ) : (
                            <h4 className="text-sm font-semibold text-slate-400 font-sans italic">
                              Untitled Link
                            </h4>
                          )}
                          
                          {isExpired ? (
                            <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 roundedbg-red-50 text-red-600 bg-red-50/70 border border-red-150 font-sans shrink-0">
                              Expired
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100 font-sans shrink-0">
                              Active
                            </span>
                          )}
                        </div>

                        {/* Short Path Url */}
                        <div className="flex items-center space-x-2.5">
                          <a 
                            href={`/r/${link.shortCode}`}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className={`text-sm md:text-md font-bold font-mono hover:underline transition-colors flex items-center gap-1 ${isExpired ? "text-slate-500 hover:text-slate-600 line-through" : "text-indigo-600 hover:text-indigo-700"}`}
                            title={isExpired ? "This link has expired" : "Test short link in new tab"}
                          >
                            {shortUrlFull}
                            <ExternalLink className="w-3" />
                          </a>
                        </div>

                        {/* Original Long Destination URL */}
                        <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                          <span className="text-indigo-750 text-[9px] uppercase font-bold font-sans px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100 shrink-0">➔ Destination</span>
                          <span className="truncate max-w-[200px] md:max-w-md font-mono" title={link.longUrl}>
                            {link.longUrl}
                          </span>
                        </div>

                        {/* Date Created & Dynamic Clicks Flame Badge */}
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400">
                          
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-sans">
                              {new Date(link.createdAt).toLocaleDateString("en-US", { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          </div>

                          <div className="flex items-center space-x-1 font-mono">
                            <Flame className={`w-3.5 h-3.5 ${clickCount > 0 ? "text-orange-500 fill-orange-500/10" : "text-slate-400"}`} />
                            <span className={clickCount > 0 ? "text-orange-600 font-bold" : "text-slate-400"}>
                              {clickCount.toLocaleString()} clicks
                            </span>
                          </div>

                          {link.expiresAt && (
                            <div className="flex items-center space-x-1 font-sans">
                              <span className="w-1 h-1 rounded-full bg-slate-300" />
                              <span className={`text-[11px] ${isExpired ? "text-red-500 font-medium" : "text-slate-400"}`}>
                                {isExpired ? "Expired on: " : "Expires: "}
                                {new Date(link.expiresAt).toLocaleDateString("en-US", { day: 'numeric', month: 'short', year: 'numeric', hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                          )}

                        </div>

                      </div>

                      {/* Right: Dashboard Action controls */}
                      <div className="flex flex-wrap items-center gap-2 md:self-center shrink-0">
                        
                        {/* 1. Copy Link Button */}
                        <button
                          onClick={() => handleCopy(link)}
                          className={`px-3 py-1.5 ${copiedId === link.id ? "bg-emerald-600 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80"} text-xs font-semibold rounded-lg transition-colors flex items-center space-x-1 shrink-0 cursor-pointer`}
                          title="Copy shortened URL"
                        >
                          {copiedId === link.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        {/* 2. Visitor Stats Button */}
                        <button
                          onClick={() => setSelectedStatsLink(link)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-indigo-700 text-xs font-semibold rounded-lg border border-slate-200/80 transition-colors flex items-center space-x-1 shrink-0 cursor-pointer"
                          title="View visitor statistics"
                        >
                          <BarChart3 className="w-3.5 h-3.55" />
                          <span>Stats</span>
                        </button>

                        {/* 3. Fast Edit Modal Trigger */}
                        <button
                          onClick={() => setEditingLink(link)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-amber-750 text-xs font-semibold rounded-lg border border-slate-200/80 transition-colors flex items-center space-x-1 shrink-0 cursor-pointer"
                          title="Edit this custom link"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {/* 4. Delete URL Trigger */}
                        <button
                          onClick={() => handleDelete(link.id)}
                          className={`p-2 rounded-lg transition-colors border shrink-0 cursor-pointer ${
                            userRole === "moderator"
                              ? "bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100/90 cursor-not-allowed"
                              : "bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200"
                          }`}
                          title={userRole === "moderator" ? "Delete restricted (Admin Only)" : "Delete this short link"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>

                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

        </div>

      </div>

      {/* Stats Analytics Modal overlay */}
      <StatsModal 
        link={selectedStatsLink}
        onClose={() => setSelectedStatsLink(null)}
      />

      {/* Target Edit Settings Modal overlay */}
      <EditModal 
        link={editingLink}
        onClose={() => setEditingLink(null)}
        onUpdate={handleLinkUpdated}
      />

      {/* Moderator Sign-in Modal overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 shadow-xl relative text-left"
          >
            <div className="flex items-center space-x-2 pb-4 border-b border-slate-100">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <User className="w-5 h-5 shrink-0" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 font-sans">Moderator Staff Sign-in</h3>
                <p className="text-[10px] text-slate-450 leading-none mt-1">Authorized curator credentials required</p>
              </div>
            </div>

            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                setLoginError(null);
                try {
                  const response = await fetch("/api/moderators/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: loginUsername.trim(), password: loginPassword })
                  });
                  const data = await response.json();
                  if (response.ok) {
                    localStorage.setItem("moderator_username", data.username);
                    localStorage.setItem("moderator_password", loginPassword);
                    localStorage.setItem("admin_user_role", "moderator");
                    setUserRole("moderator");
                    setShowLoginModal(false);
                    addToast(`Signed in successfully as Moderator: "${data.username}"`, "success");
                  } else {
                    setLoginError(data.error || "Credentials do not match any recognized Moderator profile.");
                  }
                } catch (err) {
                  setLoginError("Unexpected connection failure with the host api server.");
                }
              }} 
              className="mt-4 space-y-4"
            >
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold tracking-wider text-slate-450 font-sans block">Username</label>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))}
                  placeholder="e.g. curator_john"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-850 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-sans font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold tracking-wider text-slate-450 font-sans block">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-855 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>

              {loginError && (
                <div className="p-2.5 bg-red-50 border border-red-150 rounded-lg text-[10px] text-red-650 font-sans flex items-start space-x-1.5 leading-normal">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-550" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-550 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Toast Notification Container */}
      <div id="toast-container" className="fixed bottom-5 right-5 z-50 flex flex-col space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-center space-x-2.5 px-4.5 py-3 bg-white/95 border border-slate-200 rounded-xl shadow-lg min-w-[240px] text-xs font-sans text-slate-800 backdrop-blur-sm"
            >
              {toast.type === "success" && (
                <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
              )}
              {toast.type === "error" && (
                <AlertTriangle className="w-4.5 h-4.5 text-red-655 shrink-0" />
              )}
              {toast.type === "info" && (
                <Zap className="w-4.5 h-4.5 text-indigo-500 shrink-0" />
              )}
              <span className="font-semibold">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
