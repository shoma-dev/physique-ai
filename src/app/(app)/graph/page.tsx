// src/app/(app)/graph/page.tsx
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import GraphClient from '@/components/chart/GraphClient';

export default async function GraphPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single();

  const { data: logs } = await supabase
    .from('weekly_logs').select('*').eq('user_id', user.id)
    .order('log_date', { ascending: true }).limit(52);

  const { data: reports } = logs?.length
    ? await supabase.from('ai_reports').select('*').in('log_id', logs.map(l => l.id))
    : { data: [] };

  return <GraphClient profile={profile} logs={logs ?? []} reports={reports ?? []} />;
}
