'use client';
// src/app/auth/onboarding/page.tsx
// 初回オンボーディング — 大会日・目標・身体情報入力

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface OnboardingForm {
  display_name: string;
  competition_date: string;
  goal_weight_kg: string;
  height_cm: string;
  current_weight_kg: string;
  goal_body_fat_pct: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(1); // 1: 基本情報 / 2: 目標設定
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<OnboardingForm>({
    display_name: '',
    competition_date: '',
    goal_weight_kg: '',
    height_cm: '',
    current_weight_kg: '',
    goal_body_fat_pct: '',
  });

  function updateForm(key: keyof OnboardingForm, value: string) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }

    setLoading(true);
    setError(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push('/auth/login'); return; }

    // 1. profilesを更新
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        display_name: form.display_name,
        height_cm: parseFloat(form.height_cm),
        competition_date: form.competition_date,
        goal_weight_kg: parseFloat(form.goal_weight_kg),
        goal_body_fat_pct: form.goal_body_fat_pct ? parseFloat(form.goal_body_fat_pct) : null,
        onboarding_completed: true,
      })
      .eq('id', user.id);

    if (profileError) {
      setError(profileError.message);
      setLoading(false);
      return;
    }

    // 2. 初回ログを登録（現在体重）
    const today = new Date().toISOString().split('T')[0];
    const compDate = new Date(form.competition_date);
    const todayDate = new Date(today);
    const weeksToComp = Math.ceil((compDate.getTime() - todayDate.getTime()) / (7 * 24 * 60 * 60 * 1000));

    await supabase.from('weekly_logs').insert({
      user_id: user.id,
      log_date: today,
      weight_kg: parseFloat(form.current_weight_kg),
      weeks_to_competition: weeksToComp,
    });

    router.push('/dashboard');
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 13px',
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.09)',
    background: '#201D14',
    color: '#F4EFE6',
    fontSize: '14px',
    outline: 'none',
    fontFamily: 'inherit',
  } as const;

  const labelStyle = {
    display: 'block',
    fontSize: '9px',
    color: '#5A5448',
    letterSpacing: '0.16em',
    textTransform: 'uppercase' as const,
    marginBottom: '7px',
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0A0806',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Outfit', sans-serif",
    }}>
      <div style={{ width: '460px', padding: '0 20px' }}>

        {/* Step indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: '28px' }}>
          {[1, 2].map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i === 0 ? undefined : 1 }}>
              {i > 0 && <div style={{ flex: 1, height: '1px', background: step > 1 ? '#C9A84C' : 'rgba(255,255,255,0.09)', margin: '0 8px' }} />}
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', fontFamily: 'monospace',
                background: step > s ? '#C9A84C' : step === s ? 'rgba(201,168,76,0.08)' : '#201D14',
                color: step > s ? '#0A0806' : step === s ? '#C9A84C' : '#5A5448',
                border: step === s ? '1px solid rgba(201,168,76,0.3)' : step > s ? 'none' : '1px solid rgba(255,255,255,0.09)',
              }}>
                {step > s ? '✓' : s}
              </div>
            </div>
          ))}
        </div>

        <h1 style={{
          fontFamily: 'Georgia, serif',
          fontSize: '24px',
          fontWeight: 300,
          color: '#F4EFE6',
          marginBottom: '4px',
        }}>
          {step === 1 ? 'プロフィール設定' : '目標・大会情報'}
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace', marginBottom: '24px' }}>
          {step === 1 ? '基本情報を入力してください' : '大会逆算AIが機能するために必要な情報です'}
        </p>

        {error && (
          <div style={{
            padding: '12px 14px',
            background: 'rgba(201,107,76,0.1)',
            border: '1px solid rgba(201,107,76,0.25)',
            borderRadius: '8px',
            fontSize: '12px', color: '#C96B4C', marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div style={{
              background: '#111009',
              border: '1px solid rgba(255,255,255,0.055)',
              borderRadius: '14px',
              padding: '20px',
              marginBottom: '20px',
            }}>
              <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: '16px' }}>
                Basic Info
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={labelStyle}>表示名 <span style={{ color: '#C9A84C' }}>必須</span></label>
                <input style={inputStyle} type="text" value={form.display_name}
                  onChange={e => updateForm('display_name', e.target.value)}
                  placeholder="例: shoma" required minLength={2} maxLength={30} />
              </div>
              <div style={{ marginBottom: '0' }}>
                <label style={labelStyle}>身長 <span style={{ color: '#C9A84C' }}>必須</span></label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input style={{ ...inputStyle, flex: 1 }} type="number" value={form.height_cm}
                    onChange={e => updateForm('height_cm', e.target.value)}
                    placeholder="172" required min={100} max={250} step={0.1} />
                  <span style={{ fontSize: '12px', color: '#5A5448', whiteSpace: 'nowrap' }}>cm</span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{
              background: '#111009',
              border: '1px solid rgba(255,255,255,0.055)',
              borderRadius: '14px',
              padding: '20px',
              marginBottom: '20px',
            }}>
              <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: '16px' }}>
                Competition & Goals
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={labelStyle}>大会日 <span style={{ color: '#C9A84C' }}>必須</span></label>
                <input style={inputStyle} type="date" value={form.competition_date}
                  onChange={e => updateForm('competition_date', e.target.value)}
                  required min={new Date().toISOString().split('T')[0]} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '15px' }}>
                <div>
                  <label style={labelStyle}>現在体重 <span style={{ color: '#C9A84C' }}>必須</span></label>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input style={{ ...inputStyle, flex: 1 }} type="number" value={form.current_weight_kg}
                      onChange={e => updateForm('current_weight_kg', e.target.value)}
                      placeholder="78.0" required min={30} max={200} step={0.1} />
                    <span style={{ fontSize: '12px', color: '#5A5448' }}>kg</span>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>目標体重 <span style={{ color: '#C9A84C' }}>必須</span></label>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input style={{ ...inputStyle, flex: 1 }} type="number" value={form.goal_weight_kg}
                      onChange={e => updateForm('goal_weight_kg', e.target.value)}
                      placeholder="71.0" required min={30} max={200} step={0.1} />
                    <span style={{ fontSize: '12px', color: '#5A5448' }}>kg</span>
                  </div>
                </div>
              </div>
              <div>
                <label style={labelStyle}>目標体脂肪率 <span style={{ color: '#5A5448', fontSize: '9px' }}>任意</span></label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input style={{ ...inputStyle, flex: 1 }} type="number" value={form.goal_body_fat_pct}
                    onChange={e => updateForm('goal_body_fat_pct', e.target.value)}
                    placeholder="8.0" min={3} max={40} step={0.1} />
                  <span style={{ fontSize: '12px', color: '#5A5448' }}>%</span>
                </div>
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '13px 24px', borderRadius: '9px', border: 'none',
            background: 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
            color: '#0A0806', fontSize: '15px', fontWeight: 500,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, fontFamily: 'inherit',
          }}>
            {loading ? '保存中...' : step === 1 ? '次へ →' : 'ダッシュボードへ進む →'}
          </button>
        </form>
      </div>
    </div>
  );
}
