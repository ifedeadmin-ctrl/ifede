import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient as createServerClient } from '@/lib/supabase/server';
import AdminDashboardClient from './AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // Server-side auth check
  const supabase = createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  const adminSupabase = createAdminClient();

  // Check admin flag
  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('is_admin, name')
    .eq('id', user.id)
    .single();

  if (!profile?.is_admin) {
    redirect('/discover');
  }

  // Prefetch summary stats
  const [
    { count: totalUsers },
    { count: totalWomen },
    { count: totalMen },
    { count: pendingVerifications },
    { count: bannedUsers },
    { count: flaggedUsers },
    { count: totalWaitlist },
    { count: activeSubscriptions },
  ] = await Promise.all([
    adminSupabase.from('profiles').select('*', { count: 'exact', head: true }),
    adminSupabase.from('profiles').select('*', { count: 'exact', head: true }).eq('gender', 'female'),
    adminSupabase.from('profiles').select('*', { count: 'exact', head: true }).eq('gender', 'male'),
    adminSupabase.from('profiles').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
    adminSupabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_banned', true),
    adminSupabase.from('profiles').select('*', { count: 'exact', head: true }).gte('strike_count', 3).eq('is_banned', false),
    adminSupabase.from('waitlist').select('*', { count: 'exact', head: true }),
    adminSupabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('is_active', true).gte('expires_at', new Date().toISOString()),
  ]);

  const stats = {
    totalUsers: totalUsers || 0,
    totalWomen: totalWomen || 0,
    totalMen: totalMen || 0,
    pendingVerifications: pendingVerifications || 0,
    bannedUsers: bannedUsers || 0,
    flaggedUsers: flaggedUsers || 0,
    totalWaitlist: totalWaitlist || 0,
    activeSubscriptions: activeSubscriptions || 0,
  };

  return <AdminDashboardClient adminName={profile.name || 'Admin'} stats={stats} />;
}
