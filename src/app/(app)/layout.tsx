// src/app/(app)/layout.tsx
// 認証済みページ共通レイアウト（サイドバー付き）

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Sidebar from '@/components/layout/Sidebar';
import { calcWeeksRemaining } from '@/lib/utils/date';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('competition_date, display_name, onboarding_completed')
    .eq('id', user.id)
    .single();

  if (!profile?.onboarding_completed) redirect('/auth/onboarding');

  const weeksToCompetition = profile?.competition_date
    ? calcWeeksRemaining(profile.competition_date)
    : undefined;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#0A0806' }}>
      <Sidebar
        weeksToCompetition={weeksToCompetition}
        competitionDate={profile?.competition_date}
        displayName={profile?.display_name}
      />
      <main style={{ flex: 1, overflow: 'auto' }}>
        <div style={{
          height: '50px',
          borderBottom: '1px solid rgba(255,255,255,0.055)',
          display: 'flex', alignItems: 'center',
          padding: '0 26px', gap: '14px',
          background: '#111009',
          position: 'sticky', top: 0, zIndex: 10,
        }}>
          <div style={{
            fontFamily: 'Georgia, serif', fontSize: '16px',
            fontWeight: 400, letterSpacing: '0.06em', flex: 1, color: '#F4EFE6',
          }}>
            Physique AI
          </div>
          {weeksToCompetition != null && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '7px',
              background: 'rgba(76,175,125,0.08)',
              border: '1px solid rgba(76,175,125,0.22)',
              borderRadius: '20px', padding: '4px 12px',
              fontSize: '10px', color: '#4CAF7D',
              fontFamily: 'monospace', letterSpacing: '0.05em',
            }}>
              <span style={{
                width: '5px', height: '5px', borderRadius: '50%',
                background: '#4CAF7D', animation: 'pulse 2s infinite', flexShrink: 0,
              }} />
              COMPETITION — {weeksToCompetition} WK
            </div>
          )}
          <div style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>
            {profile?.display_name}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
