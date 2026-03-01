// src/app/api/jobs/worker/route.ts
// AIジョブワーカー — Vercel Cron (GET) または手動 (POST) で実行

import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { runTextEvaluation, runVisionEvaluation } from '@/lib/openai/evaluate';

const MAX_RETRIES = 3;

async function processJobs(request: NextRequest) {
  // 認証チェック: Vercel Cron か CRON_SECRET Bearer トークン
  const isVercelCron = request.headers.get('x-vercel-cron') === '1';
  const authHeader = request.headers.get('authorization');
  const isManual = authHeader === `Bearer ${process.env.CRON_SECRET}`;

  if (!isVercelCron && !isManual) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServiceClient();

  // pendingジョブを1件取得
  const { data: job } = await supabase
    .from('ai_jobs')
    .select('*')
    .eq('status', 'pending')
    .lt('retry_count', MAX_RETRIES)
    .order('created_at', { ascending: true })
    .limit(1)
    .single();

  if (!job) {
    return NextResponse.json({ message: 'No pending jobs' });
  }

  // processingに更新（楽観的ロック）
  const { error: lockError } = await supabase
    .from('ai_jobs')
    .update({ status: 'processing', started_at: new Date().toISOString() })
    .eq('id', job.id)
    .eq('status', 'pending');

  if (lockError) {
    return NextResponse.json({ message: 'Job taken by another worker' });
  }

  try {
    // 関連ログとプロフィールを取得
    const { data: log } = await supabase
      .from('weekly_logs')
      .select('*')
      .eq('id', job.log_id)
      .single();

    if (!log) throw new Error('Log not found');

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', job.user_id)
      .single();

    if (!profile) throw new Error('Profile not found');

    // 直近6週のログ
    const { data: recentLogs } = await supabase
      .from('weekly_logs')
      .select('log_date, weight_kg, body_fat_pct')
      .eq('user_id', job.user_id)
      .lt('log_date', log.log_date)
      .order('log_date', { ascending: false })
      .limit(6);

    // AI評価を実行
    let reportData;
    if (job.evaluation_type === 'TYPE_B' && log.photo_id) {
      const { data: photo } = await supabase
        .from('photos').select('storage_path').eq('id', log.photo_id).single();

      // 前週写真
      let prevPhotoPath: string | undefined;
      if (recentLogs?.[0]) {
        const { data: prevLog } = await supabase
          .from('weekly_logs').select('photo_id').eq('id', recentLogs[0].log_date).single();
        if (prevLog?.photo_id) {
          const { data: prevPhoto } = await supabase
            .from('photos').select('storage_path').eq('id', prevLog.photo_id).single();
          prevPhotoPath = prevPhoto?.storage_path;
        }
      }

      reportData = await runVisionEvaluation(
        profile, log, recentLogs ?? [],
        photo?.storage_path ?? '', prevPhotoPath, supabase
      );
    } else {
      reportData = await runTextEvaluation(profile, log, recentLogs ?? []);
    }

    // ai_reportsにUPSERT
    await supabase.from('ai_reports').upsert({
      log_id: job.log_id,
      user_id: job.user_id,
      ...reportData,
      generated_at: new Date().toISOString(),
    }, { onConflict: 'log_id' });

    // 完了
    await supabase.from('ai_jobs').update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    }).eq('id', job.id);

    return NextResponse.json({ message: 'Job completed', log_id: job.log_id });

  } catch (err) {
    const newCount = job.retry_count + 1;
    await supabase.from('ai_jobs').update({
      status: newCount >= MAX_RETRIES ? 'failed' : 'pending',
      retry_count: newCount,
      error_message: err instanceof Error ? err.message : 'Unknown error',
    }).eq('id', job.id);

    console.error('[Worker] Error:', err);
    return NextResponse.json({ error: 'Job failed' }, { status: 500 });
  }
}

// Vercel Cron は GET で呼ぶ
export async function GET(request: NextRequest) {
  return processJobs(request);
}

// 手動テスト用に POST も受け付ける
export async function POST(request: NextRequest) {
  return processJobs(request);
}
