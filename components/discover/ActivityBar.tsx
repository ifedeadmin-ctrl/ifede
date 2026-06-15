'use client';

import { useState, useEffect } from 'react';
import { Flame, Users, Heart, Loader2 } from 'lucide-react';

interface Stats {
  onlineCount: number;
  joinedToday: number;
  matchesToday: number;
}

export default function ActivityBar() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isHappyHour, setIsHappyHour] = useState<boolean>(false);

  useEffect(() => {
    // 1. Fetch stats
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/discover/stats');
        const data = await res.json();
        if (res.ok && data.success) {
          setStats(data.stats);
        }
      } catch (err) {
        console.error('Failed to load stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();

    // 2. Check if Happy Hour is active
    const checkHappyHour = () => {
      const now = new Date();
      // WAT is UTC + 1
      const utcHour = now.getUTCHours();
      const watHour = (utcHour + 1) % 24;
      setIsHappyHour(watHour >= 20 && watHour < 22); // 8PM to 10PM WAT
    };

    checkHappyHour();
    const interval = setInterval(() => {
      fetchStats();
      checkHappyHour();
    }, 60 * 1000); // refresh every minute

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="w-full flex justify-center py-3 text-xs text-brand-muted font-body">
        <Loader2 className="w-4 h-4 animate-spin text-[#f0a0b0] mr-2" />
        Loading activity stats...
      </div>
    );
  }

  if (!stats) return null;

  if (isHappyHour) {
    return (
      <div className="w-full bg-gradient-to-r from-amber-600/30 via-amber-500/20 to-amber-600/30 border border-amber-500/30 rounded-2xl p-4 shadow-lg shadow-amber-500/5 backdrop-blur-md relative overflow-hidden animate-pulse">
        {/* Sparkle background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#f59e0b]/20 border border-[#f59e0b]/30">
              <Flame className="w-5 h-5 text-[#f59e0b] animate-bounce" />
            </span>
            <div className="text-left">
              <h4 className="text-sm font-bold font-serif text-[#f59e0b] tracking-wide">
                🔥 Happy Hour is Active!
              </h4>
              <p className="text-[10px] text-amber-500/80 font-body">
                Lagos singles are connecting right now. Don't miss out!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold font-body text-white">
            <span className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{stats.onlineCount} online</span>
            </span>
            <span className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5 text-[#f0a0b0]" />
              <span>{stats.joinedToday} joined today</span>
            </span>
            <span className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              <Heart className="w-3.5 h-3.5 text-red-400" />
              <span>{stats.matchesToday} matches today</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Regular subtle bar
  return (
    <div className="w-full py-2.5 px-4 bg-white/5 border border-white/5 rounded-xl flex justify-center items-center backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-gray-300 font-body">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>{stats.onlineCount} online now</span>
        </span>
        <span className="text-white/15">•</span>
        <span className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-gray-500" />
          <span>{stats.joinedToday} joined today</span>
        </span>
        <span className="text-white/15">•</span>
        <span className="flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-gray-500" />
          <span>{stats.matchesToday} matches today</span>
        </span>
      </div>
    </div>
  );
}
