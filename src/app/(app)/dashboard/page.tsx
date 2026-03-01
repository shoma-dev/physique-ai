// src/app/(app)/dashboard/page.tsx
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DashboardClient from '@/components/dashboard/DashboardClient';
import { DashboardData } from '@/types/database';
import { calcWeeksRemaining } from '@/lib/utils/date';

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single();

  if (!profile) redirect('/auth/onboarding');

  const { data: recentLogs } = await supabase
    .from('weekly_logs').select('*').eq('user_id', user.id)
    .order('log_date', { ascending: false }).limit(12);

  const latestLog = recentLogs?.[0] ?? null;

  const { data: latestReport } = latestLog
    ? await supabase.from('ai_reports').select('*').eq('log_id', latestLog.id).single()
    : { data: null };

  const { data: latestPhoto } = latestLog?.photo_id
    ? await supabase.from('photos').select('*').eq('id', latestLog.photo_id).single()
    : { data: null };

  const { data: subscription } = await supabase
    .from('subscriptions').select('*').eq('user_id', user.id).single();

  const { data: pendingJob } = latestLog
    ? await supabase.from('ai_jobs').select('*').eq('log_id', latestLog.id)
        .in('status', ['pending', 'processing']).single()
    : { data: null };

  const dashboardData: DashboardData = {
    profile,
    subscription: subscription ?? null,
    latestLog: latestLog ? { ...latestLog, ai_report: latestReport ?? null, photo: latestPhoto ?? null } : null,
    recentLogs: (recentLogs ?? []).slice().reverse(),
    latestReport: latestReport ?? null,
    weeksToCompetition: calcWeeksRemaining(profile.competition_date),
    pendingJob: pendingJob ?? null,
  };

  return <DashboardClient data={dashboardData} />;
}
