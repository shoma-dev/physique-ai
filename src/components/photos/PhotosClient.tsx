'use client';
// src/components/photos/PhotosClient.tsx

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

interface LogWithPhoto {
  id: string;
  log_date: string;
  weight_kg: number;
  storagePath: string | null;
}

interface Props {
  logs: LogWithPhoto[];
  isPro: boolean;
}

export default function PhotosClient({ logs, isPro }: Props) {
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [compareA, setCompareA] = useState<string | null>(null);
  const [compareB, setCompareB] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function fetchUrls() {
      const urls: Record<string, string> = {};
      for (const log of logs) {
        if (!log.storagePath) continue;
        const { data } = await supabase.storage
          .from('progress-photos')
          .createSignedUrl(log.storagePath, 3600);
        if (data?.signedUrl) urls[log.id] = data.signedUrl;
      }
      setSignedUrls(urls);
    }
    fetchUrls();
  }, [logs]);

  const card: React.CSSProperties = {
    background: '#111009', border: '1px solid rgba(255,255,255,0.055)',
    borderRadius: '14px', padding: '20px', marginBottom: '13px',
  };

  if (!isPro) {
    return (
      <div style={{ padding: '26px', maxWidth: '700px', margin: '0 auto' }}>
        <div style={{ ...card, textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '36px', marginBottom: '16px', opacity: 0.2 }}>⊞</div>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '20px', color: '#F4EFE6', marginBottom: '10px' }}>
            写真管理はProプランのみ
          </div>
          <div style={{ fontSize: '13px', color: '#5A5448', lineHeight: 1.7, marginBottom: '20px' }}>
            進捗写真の保存・AI評価・比較機能はProプランで利用できます。
          </div>
          <a href="/settings" style={{
            display: 'inline-block', padding: '10px 24px',
            background: 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
            color: '#0A0806', borderRadius: '8px', fontSize: '13px',
            fontWeight: 500, textDecoration: 'none',
          }}>
            Proにアップグレード →
          </a>
        </div>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div style={{ padding: '26px', maxWidth: '700px', margin: '0 auto' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '25px', fontWeight: 300, color: '#F4EFE6', marginBottom: '4px' }}>
          Progress Photos
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace', marginBottom: '20px' }}>
          写真管理 · ログ入力時に写真を追加してください
        </p>
        <div style={{ ...card, textAlign: 'center', padding: '60px 20px', color: '#5A5448', fontSize: '13px' }}>
          写真がまだありません。<br />
          ログ入力ページから写真を追加できます。
        </div>
      </div>
    );
  }

  const inCompare = (id: string) => id === compareA || id === compareB;

  function handleClick(logId: string) {
    if (!compareA) {
      setCompareA(logId);
    } else if (compareA === logId) {
      setCompareA(null);
      setCompareB(null);
    } else if (!compareB) {
      setCompareB(logId);
    } else {
      // Reset and start new comparison
      setCompareA(logId);
      setCompareB(null);
    }
  }

  return (
    <div style={{ padding: '26px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '25px', fontWeight: 300, color: '#F4EFE6', marginBottom: '4px' }}>
          Progress Photos
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>
          {compareA ? '2枚目を選んで比較' : '写真を選んで比較モード開始'} · {logs.length} photos
        </p>
      </div>

      {/* Compare panel */}
      {compareA && compareB && (
        <div style={{
          ...card,
          background: 'rgba(201,168,76,0.04)',
          border: '1px solid rgba(201,168,76,0.2)',
          marginBottom: '16px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ fontSize: '9px', color: '#C9A84C', letterSpacing: '0.22em', textTransform: 'uppercase' }}>
              比較モード
            </div>
            <button onClick={() => { setCompareA(null); setCompareB(null); }}
              style={{ background: 'none', border: 'none', color: '#5A5448', cursor: 'pointer', fontSize: '20px' }}>
              ×
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {[compareA, compareB].map((logId, i) => {
              const log = logs.find(l => l.id === logId)!;
              return (
                <div key={logId}>
                  <div style={{ fontSize: '10px', color: '#5A5448', fontFamily: 'monospace', marginBottom: '8px' }}>
                    {i === 0 ? 'BEFORE' : 'AFTER'} · {log.log_date} · {log.weight_kg}kg
                  </div>
                  {signedUrls[logId] ? (
                    <img src={signedUrls[logId]} alt="progress"
                      style={{ width: '100%', borderRadius: '10px', objectFit: 'cover', aspectRatio: '3/4', display: 'block' }} />
                  ) : (
                    <div style={{
                      aspectRatio: '3/4', borderRadius: '10px',
                      background: '#201D14', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', color: '#3A3828', fontSize: '12px',
                    }}>
                      読み込み中...
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Photo grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '11px' }}>
        {logs.map(log => {
          const isA = log.id === compareA;
          const isB = log.id === compareB;
          const selected = isA || isB;
          return (
            <div key={log.id}
              onClick={() => handleClick(log.id)}
              style={{
                borderRadius: '12px', overflow: 'hidden', cursor: 'pointer',
                border: selected ? `2px solid #C9A84C` : '1px solid rgba(255,255,255,0.055)',
                position: 'relative', background: '#201D14',
              }}
            >
              {signedUrls[log.id] ? (
                <img src={signedUrls[log.id]} alt={log.log_date}
                  style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', display: 'block' }} />
              ) : (
                <div style={{
                  aspectRatio: '3/4', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', color: '#3A3828', fontSize: '12px',
                }}>
                  読み込み中...
                </div>
              )}
              {/* Info overlay */}
              <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                padding: '20px 12px 12px',
              }}>
                <div style={{ fontSize: '12px', color: '#F4EFE6', fontFamily: 'monospace' }}>{log.log_date}</div>
                <div style={{ fontSize: '11px', color: '#A89F8C' }}>{log.weight_kg} kg</div>
              </div>
              {selected && (
                <div style={{
                  position: 'absolute', top: '8px', right: '8px',
                  background: '#C9A84C', color: '#0A0806',
                  borderRadius: '50%', width: '24px', height: '24px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '12px', fontWeight: 700,
                }}>
                  {isA ? 'A' : 'B'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
