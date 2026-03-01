'use client';
// src/app/(app)/log/page.tsx
// 週次ログ入力ページ

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

export default function LogPage() {
  const router = useRouter();

  const [weightKg, setWeightKg] = useState('');
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const today = new Date().toISOString().split('T')[0];

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!weightKg) { setError('体重を入力してください'); return; }
    setLoading(true);
    setError(null);

    try {
      let photoId: string | null = null;

      if (photo) {
        const fd = new FormData();
        fd.append('photo', photo);
        fd.append('taken_at', today);
        const photoRes = await fetch('/api/photos', { method: 'POST', body: fd });
        if (photoRes.ok) {
          const { photo: uploaded } = await photoRes.json();
          photoId = uploaded.id;
        }
      }

      const res = await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          log_date: today,
          weight_kg: parseFloat(weightKg),
          body_fat_pct: bodyFatPct ? parseFloat(bodyFatPct) : null,
          photo_id: photoId,
          subjective_note: note || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'ログの保存に失敗しました');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '予期しないエラーが発生しました');
    } finally {
      setLoading(false);
    }
  }

  const ifield: React.CSSProperties = {
    width: '100%', padding: '10px 13px', borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.09)', background: '#201D14',
    color: '#F4EFE6', fontSize: '14px', outline: 'none', fontFamily: 'inherit',
  };
  const ilabel: React.CSSProperties = {
    display: 'block', fontSize: '9px', color: '#5A5448',
    letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: '7px',
  };
  const card: React.CSSProperties = {
    background: '#111009', border: '1px solid rgba(255,255,255,0.055)',
    borderRadius: '14px', padding: '20px', marginBottom: '14px',
  };
  const secTitle: React.CSSProperties = {
    fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em',
    textTransform: 'uppercase', marginBottom: '15px',
  };

  return (
    <div style={{ padding: '26px', maxWidth: '500px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '25px', fontWeight: 300, color: '#F4EFE6', marginBottom: '4px' }}>
          Weekly Log
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>
          {today} · 今週のデータを入力してください
        </p>
      </div>

      {error && (
        <div style={{
          padding: '12px 14px', background: 'rgba(201,107,76,0.1)',
          border: '1px solid rgba(201,107,76,0.25)', borderRadius: '8px',
          fontSize: '12px', color: '#C96B4C', marginBottom: '14px',
        }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Body data */}
        <div style={card}>
          <div style={secTitle}>Body Data</div>
          <div style={{ marginBottom: '15px' }}>
            <label style={ilabel}>
              体重（起床後・空腹時）<span style={{ color: '#C9A84C' }}> 必須</span>
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input style={{ ...ifield, flex: 1 }} type="number" value={weightKg}
                onChange={e => setWeightKg(e.target.value)}
                placeholder="74.2" step="0.1" min="30" max="200" required />
              <span style={{ fontSize: '12px', color: '#5A5448', flexShrink: 0 }}>kg</span>
            </div>
          </div>
          <div>
            <label style={ilabel}>
              体脂肪率（自己計測）<span style={{ color: '#3A3828' }}> 任意</span>
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input style={{ ...ifield, flex: 1 }} type="number" value={bodyFatPct}
                onChange={e => setBodyFatPct(e.target.value)}
                placeholder="11.4" step="0.1" min="3" max="50" />
              <span style={{ fontSize: '12px', color: '#5A5448', flexShrink: 0 }}>%</span>
            </div>
          </div>
        </div>

        {/* Photo */}
        <div style={card}>
          <div style={secTitle}>
            Progress Photo
            <span style={{ color: '#3A3828', fontSize: '8px', marginLeft: '6px' }}>任意 · Proプラン</span>
          </div>

          {photoPreview ? (
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: '10px' }}>
              <img src={photoPreview} alt="preview"
                style={{ height: '140px', borderRadius: '8px', objectFit: 'cover',
                  border: '1px solid rgba(201,168,76,0.2)' }} />
              <button type="button"
                onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                style={{
                  position: 'absolute', top: '6px', right: '6px',
                  background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%',
                  width: '22px', height: '22px', color: '#F4EFE6', cursor: 'pointer',
                  fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>×</button>
            </div>
          ) : (
            <div
              onClick={() => fileRef.current?.click()}
              style={{
                border: '1px dashed rgba(255,255,255,0.09)', borderRadius: '12px',
                padding: '32px', textAlign: 'center', cursor: 'pointer',
                background: '#201D14', marginBottom: '10px',
              }}
            >
              <div style={{ fontSize: '26px', opacity: 0.2, marginBottom: '9px' }}>+</div>
              <div style={{ fontSize: '13px', color: '#5A5448' }}>写真をタップして選択</div>
              <div style={{ fontSize: '10px', color: '#3A3828', marginTop: '4px', fontFamily: 'monospace' }}>
                JPG · PNG · WebP · max 10MB
              </div>
            </div>
          )}

          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange} style={{ display: 'none' }} />

          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '8px',
            padding: '10px 12px', background: 'rgba(201,168,76,0.06)',
            border: '1px solid rgba(201,168,76,0.18)', borderRadius: '8px',
            fontSize: '11px', color: '#A89F8C',
          }}>
            <span style={{ color: '#C9A84C', flexShrink: 0 }}>i</span>
            写真を追加するとAIが視覚的なコンディション評価も行います
          </div>
        </div>

        {/* Note */}
        <div style={card}>
          <div style={secTitle}>
            Subjective Note <span style={{ color: '#3A3828' }}>任意</span>
          </div>
          <textarea
            style={{ ...ifield, resize: 'none', lineHeight: 1.7 }}
            rows={3}
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="例：むくみ感あり、疲労は普通。水分摂取多め…"
            maxLength={500}
          />
          <div style={{
            fontSize: '10px', color: '#3A3828', marginTop: '5px',
            textAlign: 'right', fontFamily: 'monospace',
          }}>
            {note.length} / 500
          </div>
        </div>

        <button type="submit" disabled={loading} style={{
          width: '100%', padding: '13px 24px', borderRadius: '9px', border: 'none',
          background: loading ? '#4A3A1A' : 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
          color: '#0A0806', fontSize: '15px', fontWeight: 500,
          cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
          marginBottom: '8px',
        }}>
          {loading ? 'AI評価を生成中...' : '✦  ログを保存してAI評価を実行'}
        </button>
        <div style={{ fontSize: '10px', color: '#3A3828', textAlign: 'center', fontFamily: 'monospace' }}>
          AI評価はバックグラウンドで処理されます（最大30秒）
        </div>
      </form>
    </div>
  );
}
