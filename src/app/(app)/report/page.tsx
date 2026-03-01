// src/app/(app)/report/page.tsx
// AI 評価レポートページ

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ReportClient from '@/components/report/ReportClient';

export default async function ReportPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single();

  // 直近10週のログ + レポートをJOIN
  const { data: logs } = await supabase
    .from('weekly_logs').select('*').eq('user_id', user.id)
    .order('log_date', { ascending: false }).limit(10);

  // レポートを別取得（log_idで結合）
  const logIds = logs?.map(l => l.id) ?? [];
  const { data: reports } = logIds.length > 0
    ? await supabase.from('ai_reports').select('*').in('log_id', logIds)
    : { data: [] };

  // ペンディングジョブ確認
  const { data: pendingJob } = logs?.[0]
    ? await supabase.from('ai_jobs').select('*').eq('log_id', logs[0].id)
        .in('status', ['pending', 'processing']).single()
    : { data: null };

  return (
    <ReportClient
      profile={profile}
      logs={logs ?? []}
      reports={reports ?? []}
      pendingJob={pendingJob ?? null}
    />
  );
}
