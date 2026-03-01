// src/app/(app)/photos/page.tsx
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import PhotosClient from '@/components/photos/PhotosClient';

export default async function PhotosPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: subscription } = await supabase
    .from('subscriptions').select('plan, status').eq('user_id', user.id).single();

  const isPro = subscription != null &&
    ['PRO', 'ELITE'].includes(subscription.plan) &&
    ['active', 'trialing'].includes(subscription.status);

  // 写真付きのログを取得（photo_idがあるものだけ）
  const { data: logs } = await supabase
    .from('weekly_logs')
    .select('id, log_date, weight_kg, photo_id')
    .eq('user_id', user.id)
    .not('photo_id', 'is', null)
    .order('log_date', { ascending: false })
    .limit(20);

  // 写真メタデータを別途取得
  const photoIds = logs?.map(l => l.photo_id).filter(Boolean) as string[] ?? [];
  const { data: photos } = photoIds.length > 0
    ? await supabase.from('photos').select('id, storage_path').in('id', photoIds)
    : { data: [] };

  const photoMap = Object.fromEntries((photos ?? []).map(p => [p.id, p.storage_path]));

  const logsWithPhotos = (logs ?? []).map(log => ({
    id: log.id,
    log_date: log.log_date,
    weight_kg: log.weight_kg,
    storagePath: log.photo_id ? (photoMap[log.photo_id] ?? null) : null,
  }));

  return <PhotosClient logs={logsWithPhotos} isPro={isPro} />;
}
