// src/app/api/reports/route.ts
// AI レポート取得 API

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const logId = searchParams.get('log_id');

  if (logId) {
    const { data, error } = await supabase
      .from('ai_reports').select('*').eq('log_id', logId).eq('user_id', user.id).single();
    if (error) return NextResponse.json({ report: null });
    return NextResponse.json({ report: data });
  }

  const { data, error } = await supabase
    .from('ai_reports').select('*').eq('user_id', user.id)
    .order('generated_at', { ascending: false }).limit(20);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ reports: data });
}
