'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users, ShieldCheck, AlertTriangle, Clock,
  Ban, Check, X, Search, RefreshCw,
  LayoutDashboard, UserCheck, List, ChevronLeft, ChevronRight,
  Crown, Shield, Eye
} from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  totalWomen: number;
  totalMen: number;
  pendingVerifications: number;
  bannedUsers: number;
  flaggedUsers: number;
  totalWaitlist: number;
  activeSubscriptions: number;
}

interface UserRow {
  id: string;
  name: string;
  gender: string;
  age: number;
  city: string;
  coin_balance: number;
  is_founding_member: boolean;
  verification_status: string;
  strike_count: number;
  is_banned: boolean;
  is_admin: boolean;
  last_seen: string | null;
  created_at: string;
  subscription: { plan: string; expires_at: string } | null;
}

interface PendingVerification {
  id: string;
  name: string;
  age: number;
  city: string;
  photo_urls: string[];
  selfie_url: string | null;
  created_at: string;
}

interface WaitlistEntry {
  id: string;
  name: string;
  gender: string;
  age_range: string;
  area: string;
  whatsapp: string | null;
  email: string | null;
  created_at: string;
}

type Tab = 'overview' | 'users' | 'verification' | 'waitlist' | 'flagged';

export default function AdminDashboardClient({
  adminName,
  stats,
}: {
  adminName: string;
  stats: AdminStats;
}) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  // Users tab state
  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userGenderFilter, setUserGenderFilter] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  // Verification tab state
  const [pending, setPending] = useState<PendingVerification[]>([]);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyAction, setVerifyAction] = useState<Record<string, boolean>>({});

  // Waitlist tab state
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [waitlistTotal, setWaitlistTotal] = useState(0);
  const [waitlistPage, setWaitlistPage] = useState(1);
  const [waitlistGender, setWaitlistGender] = useState<{ Man: number; Woman: number }>({ Man: 0, Woman: 0 });
  const [waitlistArea, setWaitlistArea] = useState<Record<string, number>>({});
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ─── Fetch Users ──────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(usersPage),
        search: userSearch,
        gender: userGenderFilter,
      });
      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUsers(data.users);
      setUsersTotal(data.total);
    } catch (err: any) {
      showToast(err.message || 'Failed to load users.', 'error');
    } finally {
      setUsersLoading(false);
    }
  }, [usersPage, userSearch, userGenderFilter]);

  // ─── Fetch Pending Verifications ──────────────────────────────────────────
  const fetchPending = useCallback(async () => {
    setVerifyLoading(true);
    try {
      const res = await fetch('/api/admin/verify');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPending(data.pending);
    } catch (err: any) {
      showToast(err.message || 'Failed to load verifications.', 'error');
    } finally {
      setVerifyLoading(false);
    }
  }, []);

  // ─── Fetch Waitlist ───────────────────────────────────────────────────────
  const fetchWaitlist = useCallback(async () => {
    setWaitlistLoading(true);
    try {
      const res = await fetch(`/api/admin/waitlist?page=${waitlistPage}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setWaitlist(data.waitlist);
      setWaitlistTotal(data.total);
      setWaitlistGender(data.gender_breakdown);
      setWaitlistArea(data.area_breakdown);
    } catch (err: any) {
      showToast(err.message || 'Failed to load waitlist.', 'error');
    } finally {
      setWaitlistLoading(false);
    }
  }, [waitlistPage]);

  useEffect(() => {
    if (activeTab === 'users' || activeTab === 'flagged') fetchUsers();
  }, [activeTab, fetchUsers]);

  useEffect(() => {
    if (activeTab === 'verification') fetchPending();
  }, [activeTab, fetchPending]);

  useEffect(() => {
    if (activeTab === 'waitlist') fetchWaitlist();
  }, [activeTab, fetchWaitlist]);

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleBanToggle = async (userId: string, currentBan: boolean) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_user_id: userId, is_banned: !currentBan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_banned: !currentBan } : u))
      );
      showToast(!currentBan ? 'User banned.' : 'User unbanned.');
    } catch (err: any) {
      showToast(err.message || 'Action failed.', 'error');
    }
  };

  const handleVerify = async (userId: string, action: 'approve' | 'reject') => {
    setVerifyAction((prev) => ({ ...prev, [userId]: true }));
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPending((prev) => prev.filter((p) => p.id !== userId));
      showToast(action === 'approve' ? '✅ Profile verified — user notified!' : '❌ Selfie rejected.');
    } catch (err: any) {
      showToast(err.message || 'Verification action failed.', 'error');
    } finally {
      setVerifyAction((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // ─── Tab definitions ──────────────────────────────────────────────────────
  const tabs: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'verification', label: 'Selfie Queue', icon: <UserCheck className="w-4 h-4" />, badge: stats.pendingVerifications },
    { id: 'users', label: 'All Users', icon: <Users className="w-4 h-4" /> },
    { id: 'flagged', label: 'Flagged', icon: <AlertTriangle className="w-4 h-4" />, badge: stats.flaggedUsers },
    { id: 'waitlist', label: 'Waitlist', icon: <List className="w-4 h-4" /> },
  ];

  const displayedUsers = activeTab === 'flagged'
    ? users.filter((u) => u.strike_count >= 3 && !u.is_banned)
    : users;

  return (
    <div className="min-h-screen bg-[#08010f] text-white font-body">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-xl animate-in fade-in duration-200 ${
            toast.type === 'success'
              ? 'bg-green-900/80 border border-green-500/40 text-green-300'
              : 'bg-red-900/80 border border-red-500/40 text-red-300'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="border-b border-white/8 bg-[#0a0112]/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#f0a0b0] to-pink-600 flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#08010f]" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white font-serif">Ifede Admin</h1>
              <p className="text-xs text-gray-500">Welcome, {adminName}</p>
            </div>
          </div>
          <span className="text-xs bg-[#f0a0b0]/10 border border-[#f0a0b0]/20 text-[#f0a0b0] px-3 py-1 rounded-full font-semibold">
            Admin Console
          </span>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto pb-0 scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`admin-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-all duration-200 ${
                activeTab === tab.id
                  ? 'border-[#f0a0b0] text-[#f0a0b0]'
                  : 'border-transparent text-gray-500 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.badge && tab.badge > 0 ? (
                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* ─── OVERVIEW TAB ─────────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-serif font-bold text-white">Dashboard Overview</h2>
              <p className="text-gray-500 text-sm mt-1">Real-time platform health and metrics.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: stats.totalUsers, icon: <Users className="w-5 h-5" />, color: '#f0a0b0' },
                { label: 'Women 👩', value: stats.totalWomen, icon: null, color: '#f0a0b0' },
                { label: 'Men 👨', value: stats.totalMen, icon: null, color: '#818cf8' },
                { label: 'Active Subs', value: stats.activeSubscriptions, icon: null, color: '#4ade80' },
                { label: 'Waitlist', value: stats.totalWaitlist, icon: <Clock className="w-5 h-5" />, color: '#f59e0b' },
                { label: 'Pending Selfies', value: stats.pendingVerifications, icon: <ShieldCheck className="w-5 h-5" />, color: '#38bdf8' },
                { label: 'Flagged Users', value: stats.flaggedUsers, icon: <AlertTriangle className="w-5 h-5" />, color: '#f87171' },
                { label: 'Banned Users', value: stats.bannedUsers, icon: <Ban className="w-5 h-5" />, color: '#ef4444' },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="bg-white/4 border border-white/8 rounded-2xl p-5 hover:border-white/15 transition-all duration-200"
                >
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-gray-500 font-semibold">{stat.label}</p>
                    {stat.icon && (
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${stat.color}15`, color: stat.color }}
                      >
                        {stat.icon}
                      </div>
                    )}
                  </div>
                  <p
                    className="text-3xl font-bold font-serif"
                    style={{ color: stat.color }}
                  >
                    {stat.value.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            {/* Gender Ratio */}
            <div className="bg-white/4 border border-white/8 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">Gender Ratio</h3>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#f0a0b0]">Women</span>
                    <span className="text-gray-400">
                      {stats.totalUsers > 0 ? Math.round((stats.totalWomen / stats.totalUsers) * 100) : 0}%
                    </span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#f0a0b0] rounded-full transition-all duration-700"
                      style={{
                        width: `${stats.totalUsers > 0 ? (stats.totalWomen / stats.totalUsers) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-indigo-400">Men</span>
                    <span className="text-gray-400">
                      {stats.totalUsers > 0 ? Math.round((stats.totalMen / stats.totalUsers) * 100) : 0}%
                    </span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-400 rounded-full transition-all duration-700"
                      style={{
                        width: `${stats.totalUsers > 0 ? (stats.totalMen / stats.totalUsers) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── SELFIE VERIFICATION QUEUE ────────────────────────────────── */}
        {activeTab === 'verification' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-serif font-bold text-white">Selfie Verification Queue</h2>
                <p className="text-gray-500 text-sm mt-1">
                  {verifyLoading ? 'Loading...' : `${pending.length} profile${pending.length !== 1 ? 's' : ''} awaiting review`}
                </p>
              </div>
              <button
                id="refresh-verification-btn"
                onClick={fetchPending}
                className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors px-3 py-2 bg-white/5 rounded-xl border border-white/10"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            {verifyLoading ? (
              <div className="flex justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#f0a0b0] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : pending.length === 0 ? (
              <div className="text-center py-20 text-gray-500">
                <ShieldCheck className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No selfies pending review. Queue is clear! ✅</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {pending.map((profile) => (
                  <div
                    key={profile.id}
                    className="bg-white/4 border border-white/8 rounded-2xl overflow-hidden hover:border-white/15 transition-all duration-200"
                  >
                    {/* Profile Info */}
                    <div className="px-4 py-3 border-b border-white/8 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#f0a0b0]/20 flex items-center justify-center text-[#f0a0b0] font-bold text-sm">
                        {profile.name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">{profile.name}</p>
                        <p className="text-xs text-gray-500">{profile.age} · {profile.city}</p>
                      </div>
                    </div>

                    {/* Side-by-side photos */}
                    <div className="grid grid-cols-2 gap-1 p-3">
                      <div className="space-y-1">
                        <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider text-center">Profile Photo</p>
                        <div className="aspect-square rounded-xl overflow-hidden bg-white/5">
                          {profile.photo_urls?.[0] ? (
                            <img
                              src={profile.photo_urls[0]}
                              alt="Profile photo"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">No photo</div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider text-center">Selfie</p>
                        <div className="aspect-square rounded-xl overflow-hidden bg-white/5">
                          {profile.selfie_url ? (
                            <img
                              src={profile.selfie_url}
                              alt="Verification selfie"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">No selfie</div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="px-3 pb-3 flex gap-2">
                      <button
                        id={`approve-${profile.id}`}
                        onClick={() => handleVerify(profile.id, 'approve')}
                        disabled={verifyAction[profile.id]}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-green-500/15 hover:bg-green-500/25 border border-green-500/30 text-green-400 font-bold text-xs py-2.5 rounded-xl transition-all duration-200 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {verifyAction[profile.id] ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        id={`reject-${profile.id}`}
                        onClick={() => handleVerify(profile.id, 'reject')}
                        disabled={verifyAction[profile.id]}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 font-bold text-xs py-2.5 rounded-xl transition-all duration-200 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── USERS TABLE (All / Flagged) ──────────────────────────────── */}
        {(activeTab === 'users' || activeTab === 'flagged') && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
              <div>
                <h2 className="text-2xl font-serif font-bold text-white">
                  {activeTab === 'flagged' ? '⚠️ Flagged Users' : 'All Users'}
                </h2>
                <p className="text-gray-500 text-sm mt-1">
                  {usersLoading ? 'Loading...' : `${activeTab === 'flagged' ? displayedUsers.length : usersTotal} user${usersTotal !== 1 ? 's' : ''}`}
                </p>
              </div>
              {activeTab === 'users' && (
                <div className="flex gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search by name…"
                      value={userSearch}
                      onChange={(e) => { setUserSearch(e.target.value); setUsersPage(1); }}
                      className="pl-8 pr-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#f0a0b0] transition-colors w-44"
                    />
                  </div>
                  <select
                    value={userGenderFilter}
                    onChange={(e) => { setUserGenderFilter(e.target.value); setUsersPage(1); }}
                    className="px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#f0a0b0] transition-colors"
                  >
                    <option value="">All genders</option>
                    <option value="female">Women</option>
                    <option value="male">Men</option>
                  </select>
                  <button
                    onClick={fetchUsers}
                    className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors px-3 py-2 bg-white/5 rounded-xl border border-white/10"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {usersLoading ? (
              <div className="flex justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#f0a0b0] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-white/8">
                <table className="w-full">
                  <thead className="bg-white/4 text-left">
                    <tr>
                      {['Name', 'Gender', 'City', 'Balance', 'Status', 'Strikes', 'Subscription', 'Actions'].map((h) => (
                        <th key={h} className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {displayedUsers.map((u) => (
                      <tr
                        key={u.id}
                        className={`hover:bg-white/2 transition-colors ${u.is_banned ? 'opacity-50' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[#f0a0b0]/15 flex items-center justify-center text-[#f0a0b0] text-xs font-bold shrink-0">
                              {u.name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-white flex items-center gap-1">
                                {u.name}
                                {u.is_founding_member && <Crown className="w-3 h-3 text-[#f59e0b]" />}
                                {u.is_admin && <Shield className="w-3 h-3 text-blue-400" />}
                              </p>
                              <p className="text-[10px] text-gray-600">Age {u.age}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-400 capitalize">{u.gender}</td>
                        <td className="px-4 py-3 text-xs text-gray-400">{u.city}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#f59e0b]">
                          🪙 {u.coin_balance}
                        </td>
                        <td className="px-4 py-3">
                          {u.is_banned ? (
                            <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-1 rounded-full font-semibold">Banned</span>
                          ) : u.verification_status === 'verified' ? (
                            <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-1 rounded-full font-semibold">✅ Verified</span>
                          ) : u.verification_status === 'pending' ? (
                            <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-1 rounded-full font-semibold">⏳ Pending</span>
                          ) : (
                            <span className="text-[10px] bg-white/5 text-gray-500 px-2 py-1 rounded-full font-semibold">Unverified</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-bold ${u.strike_count >= 3 ? 'text-red-400' : u.strike_count > 0 ? 'text-amber-400' : 'text-gray-600'}`}
                          >
                            {u.strike_count} / 3
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-400">
                          {u.subscription ? (
                            <span className="text-green-400 font-semibold capitalize">{u.subscription.plan}</span>
                          ) : (
                            <span className="text-gray-600">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            id={`ban-toggle-${u.id}`}
                            onClick={() => handleBanToggle(u.id, u.is_banned)}
                            className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all duration-200 ${
                              u.is_banned
                                ? 'bg-green-500/15 text-green-400 border border-green-500/30 hover:bg-green-500/25'
                                : 'bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25'
                            }`}
                          >
                            {u.is_banned ? (
                              <><Check className="w-3 h-3" /> Unban</>
                            ) : (
                              <><Ban className="w-3 h-3" /> Ban</>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination (users tab only) */}
            {activeTab === 'users' && usersTotal > 50 && (
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Page {usersPage} of {Math.ceil(usersTotal / 50)}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                    disabled={usersPage === 1}
                    className="p-2 bg-white/5 border border-white/10 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setUsersPage((p) => p + 1)}
                    disabled={usersPage >= Math.ceil(usersTotal / 50)}
                    className="p-2 bg-white/5 border border-white/10 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── WAITLIST TAB ─────────────────────────────────────────────── */}
        {activeTab === 'waitlist' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-serif font-bold text-white">Waitlist</h2>
                <p className="text-gray-500 text-sm mt-1">
                  {waitlistLoading ? 'Loading...' : `${waitlistTotal.toLocaleString()} signups`}
                </p>
              </div>
              <button
                id="refresh-waitlist-btn"
                onClick={fetchWaitlist}
                className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors px-3 py-2 bg-white/5 rounded-xl border border-white/10"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            {/* Gender + Area breakdown */}
            {!waitlistLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white/4 border border-white/8 rounded-2xl p-5">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Gender Breakdown</h3>
                  <div className="space-y-2">
                    {[
                      { label: 'Women 👩', count: waitlistGender.Woman, color: '#f0a0b0' },
                      { label: 'Men 👨', count: waitlistGender.Man, color: '#818cf8' },
                    ].map((g) => (
                      <div key={g.label} className="flex items-center gap-3">
                        <span className="text-xs text-gray-400 w-16">{g.label}</span>
                        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              backgroundColor: g.color,
                              width: `${waitlistTotal > 0 ? (g.count / waitlistTotal) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs font-bold" style={{ color: g.color }}>
                          {g.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white/4 border border-white/8 rounded-2xl p-5">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Top Areas</h3>
                  <div className="space-y-1.5">
                    {Object.entries(waitlistArea)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 6)
                      .map(([area, count]) => (
                        <div key={area} className="flex items-center justify-between">
                          <span className="text-xs text-gray-400">{area}</span>
                          <span className="text-xs font-bold text-[#f59e0b]">{count}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Waitlist table */}
            {waitlistLoading ? (
              <div className="flex justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#f0a0b0] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-white/8">
                  <table className="w-full">
                    <thead className="bg-white/4">
                      <tr>
                        {['Name', 'Gender', 'Age Range', 'Area', 'WhatsApp', 'Email', 'Signed Up'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {waitlist.map((entry) => (
                        <tr key={entry.id} className="hover:bg-white/2 transition-colors">
                          <td className="px-4 py-3 text-xs font-semibold text-white">{entry.name}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{entry.gender}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{entry.age_range}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{entry.area}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{entry.whatsapp || '—'}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{entry.email || '—'}</td>
                          <td className="px-4 py-3 text-xs text-gray-600">
                            {new Date(entry.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Waitlist Pagination */}
                {waitlistTotal > 50 && (
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-500">
                      Page {waitlistPage} of {Math.ceil(waitlistTotal / 50)}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setWaitlistPage((p) => Math.max(1, p - 1))}
                        disabled={waitlistPage === 1}
                        className="p-2 bg-white/5 border border-white/10 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setWaitlistPage((p) => p + 1)}
                        disabled={waitlistPage >= Math.ceil(waitlistTotal / 50)}
                        className="p-2 bg-white/5 border border-white/10 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
