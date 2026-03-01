// src/app/api/logs/route.ts
// 週次ログ作成 API
// POST /api/logs — ログ保存 + AIジョブキューイング

import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { z } from 'zod';


// バリデーションスキーマ
const CreateLogSchema = z.object({
  log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weight_kg: z.number().min(30).max(200),
  body_fat_pct: z.number().min(3).max(50).nullable().optional(),
  photo_id: z.string().uuid().nullable().optional(),
  subjective_note: z.string().max(500).nullable().optional(),
});

export async function POST(request: NextRequest) {
  try {
    // 1. 認証確認
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Proプラン確認（AI評価はProのみ）
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan, status')
      .eq('user_id', user.id)
      .single();

    const isPro = subscription &&
      ['PRO', 'ELITE'].includes(subscription.plan) &&
      ['active', 'trialing'].includes(subscription.status);

    // 3. リクエストボディをバリデーション
    const body = await request.json();
    const parsed = CreateLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
    }
    const data = parsed.data;

    // 4. プロフィールから大会日を取得（weeks_to_competition計算用）
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('competition_date')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const logDate = new Date(data.log_date);
    const compDate = new Date(profile.competition_date);
    const weeksToCompetition = Math.max(0, Math.ceil(
      (compDate.getTime() - logDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
    ));

    // 5. weekly_logs に UPSERT（同一日付は上書き）
    const { data: log, error: logError } = await supabase
      .from('weekly_logs')
      .upsert({
        user_id: user.id,
        log_date: data.log_date,
        weight_kg: data.weight_kg,
        body_fat_pct: data.body_fat_pct ?? null,
        photo_id: data.photo_id ?? null,
        subjective_note: data.subjective_note ?? null,
        weeks_to_competition: weeksToCompetition,
      }, {
        onConflict: 'user_id,log_date',
        ignoreDuplicates: false,
      })
      .select()
      .single();

    if (logError) {
      return NextResponse.json({ error: logError.message }, { status: 500 });
    }

    // 6. Proプランの場合のみAIジョブをキューに追加
    if (isPro && log) {
      const serviceClient = createServiceClient();

      // 写真があるかどうかでType A/Bを判定
      const evaluationType = data.photo_id ? 'TYPE_B' : 'TYPE_A';

      // 既存ジョブがあれば削除してから再INSERT（再評価の場合）
      await serviceClient
        .from('ai_jobs')
        .delete()
        .eq('log_id', log.id)
        .in('status', ['pending', 'failed']);

      await serviceClient
        .from('ai_jobs')
        .insert({
          log_id: log.id,
          user_id: user.id,
          status: 'pending',
          evaluation_type: evaluationType,
        });
    }

    return NextResponse.json({
      log,
      ai_evaluation_queued: isPro,
      message: isPro
        ? 'ログを保存しました。AI評価を生成中です（最大30秒）。'
        : 'ログを保存しました。AI評価はProプランで利用できます。',
    }, { status: 201 });

  } catch (err) {
    console.error('[POST /api/logs]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// GET /api/logs — ログ一覧取得（ダッシュボード・グラフ用）
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') ?? '12');

    const { data: logs, error } = await supabase
      .from('weekly_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('log_date', { ascending: false })
      .limit(limit);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ logs });

  } catch (err) {
    console.error('[GET /api/logs]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
