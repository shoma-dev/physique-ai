// src/app/(app)/settings/page.tsx
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import SettingsClient from '@/components/settings/SettingsClient';

export default async function SettingsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single();

  const { data: subscription } = await supabase
    .from('subscriptions').select('*').eq('user_id', user.id).single();

  return (
    <SettingsClient
      profile={profile}
      subscription={subscription ?? null}
      userEmail={user.email ?? ''}
    />
  );
}
