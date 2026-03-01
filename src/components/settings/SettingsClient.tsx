'use client';
// src/components/settings/SettingsClient.tsx

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Profile, Subscription } from '@/types/database';

interface Props {
  profile: Profile | null;
  subscription: Subscription | null;
  userEmail: string;
}

const PLAN_LABEL: Record<string, string> = {
  FREE: 'Free', PRO: 'Pro', ELITE: 'Elite',
};
const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  active: { label: 'アクティブ', color: '#4CAF7D' },
  trialing: { label: 'トライアル中', color: '#C9A84C' },
  past_due: { label: '支払い遅延', color: '#C96B4C' },
  canceled: { label: '解約済み', color: '#5A5448' },
  inactive: { label: '未加入', color: '#5A5448' },
};

export default function SettingsClient({ profile, subscription, userEmail }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [heightCm, setHeightCm] = useState(String(profile?.height_cm ?? ''));
  const [competitionDate, setCompetitionDate] = useState(profile?.competition_date ?? '');
  const [goalWeightKg, setGoalWeightKg] = useState(String(profile?.goal_weight_kg ?? ''));
  const [goalBodyFatPct, setGoalBodyFatPct] = useState(String(profile?.goal_body_fat_pct ?? ''));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPro = subscription &&
    ['PRO', 'ELITE'].includes(subscription.plan) &&
    ['active', 'trialing'].includes(subscription.status);

  const planStatus = subscription
    ? STATUS_LABEL[subscription.status] ?? STATUS_LABEL.inactive
    : STATUS_LABEL.inactive;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        display_name: displayName,
        height_cm: parseFloat(heightCm),
        competition_date: competitionDate,
        goal_weight_kg: parseFloat(goalWeightKg),
        goal_body_fat_pct: goalBodyFatPct ? parseFloat(goalBodyFatPct) : null,
      })
      .eq('id', user.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      router.refresh();
    }
    setSaving(false);
  }

  async function handleCheckout() {
    const res = await fetch('/api/stripe/checkout', { method: 'POST' });
    const { url } = await res.json();
    if (url) window.location.href = url;
  }

  const card: React.CSSProperties = {
    background: '#111009', border: '1px solid rgba(255,255,255,0.055)',
    borderRadius: '14px', padding: '20px', marginBottom: '13px',
  };
  const ifield: React.CSSProperties = {
    width: '100%', padding: '10px 13px', borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.09)', background: '#201D14',
    color: '#F4EFE6', fontSize: '14px', outline: 'none', fontFamily: 'inherit',
  };
  const ilabel: React.CSSProperties = {
    display: 'block', fontSize: '9px', color: '#5A5448',
    letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: '7px',
  };
  const secTitle: React.CSSProperties = {
    fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em',
    textTransform: 'uppercase', marginBottom: '16px',
  };

  return (
    <div style={{ padding: '26px', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '25px', fontWeight: 300, color: '#F4EFE6', marginBottom: '4px' }}>
          Settings
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>
          {userEmail}
        </p>
      </div>

      {/* Subscription */}
      <div style={{
        ...card,
        background: isPro ? 'rgba(201,168,76,0.05)' : '#111009',
        border: isPro ? '1px solid rgba(201,168,76,0.2)' : '1px solid rgba(255,255,255,0.055)',
      }}>
        <div style={secTitle}>Plan</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <div style={{
              fontFamily: 'Georgia, serif', fontSize: '24px', fontWeight: 400,
              color: isPro ? '#E8C97A' : '#A89F8C',
            }}>
              {PLAN_LABEL[subscription?.plan ?? 'FREE']}
            </div>
            <div style={{
              fontSize: '11px', fontFamily: 'monospace', marginTop: '4px',
              color: planStatus.color,
            }}>
              {planStatus.label}
              {subscription?.current_period_ends_at && (
                <span style={{ color: '#5A5448' }}>
                  {' · '}次回請求: {new Date(subscription.current_period_ends_at).toLocaleDateString('ja-JP')}
                </span>
              )}
            </div>
          </div>
          {!isPro && (
            <button onClick={handleCheckout} style={{
              padding: '10px 20px', borderRadius: '8px', border: 'none',
              background: 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
              color: '#0A0806', fontSize: '13px', fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              Proにアップグレード
            </button>
          )}
        </div>
        {!isPro && (
          <div style={{
            padding: '12px 14px', background: '#201D14', borderRadius: '10px',
            fontSize: '11px', color: '#5A5448', lineHeight: 1.7,
          }}>
            <div style={{ color: '#C9A84C', marginBottom: '6px', fontSize: '10px', letterSpacing: '0.1em' }}>
              Proプランの機能
            </div>
            ✦ 週次AI評価（GPT-4o）· 写真アップロード · 写真比較 · 無制限ログ
            <br />
            ¥3,480/月 · 14日間無料トライアル
          </div>
        )}
      </div>

      {/* Profile form */}
      <form onSubmit={handleSave}>
        <div style={card}>
          <div style={secTitle}>プロフィール</div>

          {error && (
            <div style={{
              padding: '10px 12px', background: 'rgba(201,107,76,0.1)',
              border: '1px solid rgba(201,107,76,0.25)', borderRadius: '8px',
              fontSize: '12px', color: '#C96B4C', marginBottom: '14px',
            }}>
              {error}
            </div>
          )}
          {saved && (
            <div style={{
              padding: '10px 12px', background: 'rgba(76,175,125,0.1)',
              border: '1px solid rgba(76,175,125,0.25)', borderRadius: '8px',
              fontSize: '12px', color: '#4CAF7D', marginBottom: '14px',
            }}>
              ✓ 保存しました
            </div>
          )}

          <div style={{ marginBottom: '14px' }}>
            <label style={ilabel}>表示名</label>
            <input style={ifield} type="text" value={displayName}
              onChange={e => setDisplayName(e.target.value)} minLength={2} maxLength={30} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={ilabel}>身長 (cm)</label>
              <input style={ifield} type="number" value={heightCm}
                onChange={e => setHeightCm(e.target.value)} step="0.1" min="100" max="250" />
            </div>
            <div>
              <label style={ilabel}>大会日</label>
              <input style={ifield} type="date" value={competitionDate}
                onChange={e => setCompetitionDate(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={ilabel}>目標体重 (kg)</label>
              <input style={ifield} type="number" value={goalWeightKg}
                onChange={e => setGoalWeightKg(e.target.value)} step="0.1" min="30" max="200" />
            </div>
            <div>
              <label style={ilabel}>目標体脂肪率 (%) <span style={{ color: '#3A3828' }}>任意</span></label>
              <input style={ifield} type="number" value={goalBodyFatPct}
                onChange={e => setGoalBodyFatPct(e.target.value)} step="0.1" min="3" max="40" />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} style={{
          width: '100%', padding: '13px', borderRadius: '9px', border: 'none',
          background: saving ? '#4A3A1A' : 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
          color: '#0A0806', fontSize: '15px', fontWeight: 500,
          cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
        }}>
          {saving ? '保存中...' : '変更を保存'}
        </button>
      </form>

      {/* Danger zone */}
      <div style={{ ...card, marginTop: '20px', border: '1px solid rgba(201,107,76,0.2)' }}>
        <div style={{ ...secTitle, color: '#C96B4C' }}>Danger Zone</div>
        <div style={{ fontSize: '12px', color: '#5A5448', lineHeight: 1.7, marginBottom: '14px' }}>
          アカウントを削除すると、全データ・写真・レポートが完全に削除されます。この操作は取り消せません。
        </div>
        <button
          onClick={async () => {
            if (!confirm('本当にアカウントを削除しますか？この操作は取り消せません。')) return;
            await supabase.auth.signOut();
            router.push('/auth/login');
          }}
          style={{
            padding: '8px 16px', borderRadius: '8px', cursor: 'pointer',
            background: 'none', border: '1px solid rgba(201,107,76,0.3)',
            color: '#C96B4C', fontSize: '12px', fontFamily: 'inherit',
          }}>
          アカウントを削除
        </button>
      </div>
    </div>
  );
}
