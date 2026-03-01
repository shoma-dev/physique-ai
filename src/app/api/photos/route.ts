// src/app/api/photos/route.ts
// 写真アップロード API
// POST /api/photos — Supabase Storageにアップロード + photosテーブルに記録

import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { randomUUID } from 'crypto';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
  try {
    // 1. 認証確認
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Proプラン確認
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan, status')
      .eq('user_id', user.id)
      .single();

    const isPro = subscription &&
      ['PRO', 'ELITE'].includes(subscription.plan) &&
      ['active', 'trialing'].includes(subscription.status);

    if (!isPro) {
      return NextResponse.json(
        { error: '写真アップロードはProプランのみ利用できます。' },
        { status: 403 }
      );
    }

    // 3. FormDataから画像を取得
    const formData = await request.formData();
    const file = formData.get('photo') as File | null;
    const takenAt = formData.get('taken_at') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!ALLOWED_MIME.includes(file.type)) {
      return NextResponse.json(
        { error: 'JPG・PNG・WebPのみアップロード可能です。' },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'ファイルサイズは10MB以下にしてください。' },
        { status: 400 }
      );
    }

    // 4. Supabase Storage にアップロード
    const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
    const fileName = `${randomUUID()}.${ext}`;
    const storagePath = `photos/${user.id}/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from('progress-photos')
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // 5. photos テーブルにメタデータ登録（service role で書き込み）
    const serviceClient = createServiceClient();
    const { data: photo, error: dbError } = await serviceClient
      .from('photos')
      .insert({
        user_id: user.id,
        storage_path: storagePath,
        original_filename: file.name,
        mime_type: file.type,
        size_bytes: file.size,
        taken_at: takenAt ?? null,
      })
      .select()
      .single();

    if (dbError) {
      // Storageへのアップロードをロールバック
      await supabase.storage.from('progress-photos').remove([storagePath]);
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json({ photo }, { status: 201 });

  } catch (err) {
    console.error('[POST /api/photos]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
