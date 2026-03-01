'use client';
// src/components/chart/GraphClient.tsx

import {
  ComposedChart, Area, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, Cell,
} from 'recharts';
import { Profile, WeeklyLog, AIReport } from '@/types/database';
import { useState } from 'react';

interface Props {
  profile: Profile | null;
  logs: WeeklyLog[];
  reports: AIReport[];
}

type View = 'weight' | 'bodyfat' | 'both';

export default function GraphClient({ profile, logs, reports }: Props) {
  const [view, setView] = useState<View>('weight');

  const reportMap = Object.fromEntries(reports.map(r => [r.log_id, r]));

  const data = logs.map((log, i) => {
    const prev = logs[i - 1];
    const change = prev ? Math.round((log.weight_kg - prev.weight_kg) * 100) / 100 : null;
    return {
      date: log.log_date.slice(5),
      fullDate: log.log_date,
      weight: log.weight_kg,
      bodyFat: log.body_fat_pct,
      change,
      paceStatus: reportMap[log.id]?.pace_status,
    };
  });

  const goalWeight = profile?.goal_weight_kg ?? null;
  const weights = data.map(d => d.weight);
  const minW = Math.min(...weights, goalWeight ?? 999) - 2;
  const maxW = Math.max(...weights) + 1;

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div style={{
        background: '#1A1810', border: '1px solid rgba(201,168,76,0.2)',
        borderRadius: '10px', padding: '10px 14px', fontSize: '11px', fontFamily: 'monospace',
      }}>
        <div style={{ color: '#5A5448', marginBottom: '6px' }}>{d?.fullDate}</div>
        {d?.weight && <div style={{ color: '#E8C97A' }}>体重: {d.weight} kg</div>}
        {d?.bodyFat != null && <div style={{ color: '#5A8ACA' }}>体脂肪: {d.bodyFat} %</div>}
        {d?.change != null && (
          <div style={{ color: d.change < 0 ? '#4CAF7D' : '#C96B4C' }}>
            前週比: {d.change > 0 ? '+' : ''}{d.change} kg
          </div>
        )}
      </div>
    );
  };

  const card: React.CSSProperties = {
    background: '#111009', border: '1px solid rgba(255,255,255,0.055)',
    borderRadius: '14px', padding: '20px', marginBottom: '13px',
  };

  const totalChange = logs.length >= 2
    ? Math.round((logs[logs.length - 1].weight_kg - logs[0].weight_kg) * 10) / 10
    : null;
  const avgChange = logs.length >= 2
    ? Math.round(((logs[logs.length - 1].weight_kg - logs[0].weight_kg) / (logs.length - 1)) * 100) / 100
    : null;
  const currentGap = logs.length && goalWeight != null
    ? Math.round((logs[logs.length - 1].weight_kg - goalWeight) * 10) / 10
    : null;

  return (
    <div style={{ padding: '26px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '25px', fontWeight: 300, color: '#F4EFE6', marginBottom: '4px' }}>
          Weight Graph
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>
          全期間の体重・体脂肪率推移
        </p>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '11px', marginBottom: '16px' }}>
        {[
          { label: '記録週数', value: `${logs.length}`, unit: 'wk' },
          { label: '総変化量', value: totalChange != null ? `${totalChange}` : '—', unit: 'kg' },
          { label: '週平均変化', value: avgChange != null ? `${avgChange}` : '—', unit: 'kg/wk' },
          { label: '目標まで', value: currentGap != null ? `${currentGap}` : '—', unit: 'kg' },
        ].map(item => (
          <div key={item.label} style={{ ...card, marginBottom: 0 }}>
            <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.18em', textTransform: 'uppercase', marginBottom: '7px' }}>
              {item.label}
            </div>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: '28px', fontWeight: 300, lineHeight: 1 }}>
              {item.value}
              <span style={{ fontSize: '11px', color: '#5A5448', marginLeft: '3px' }}>{item.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* View toggle */}
      <div style={{ ...card, display: 'flex', gap: '8px', alignItems: 'center' }}>
        <span style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.18em', textTransform: 'uppercase', marginRight: '4px' }}>
          表示
        </span>
        {(['weight', 'bodyfat', 'both'] as View[]).map(v => (
          <button key={v} onClick={() => setView(v)} style={{
            padding: '5px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer',
            fontSize: '11px', fontFamily: 'monospace',
            background: view === v ? '#C9A84C' : 'rgba(255,255,255,0.04)',
            color: view === v ? '#0A0806' : '#5A5448',
          }}>
            {{ weight: '体重', bodyfat: '体脂肪率', both: '両方' }[v]}
          </button>
        ))}
      </div>

      {/* Main chart */}
      {data.length === 0 ? (
        <div style={{ ...card, textAlign: 'center', padding: '60px', color: '#5A5448', fontSize: '13px' }}>
          まだデータがありません。ログを入力してください。
        </div>
      ) : (
        <div style={card}>
          <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: '20px' }}>
            体重推移グラフ
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: -15 }}>
              <defs>
                <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C9A84C" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#C9A84C" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="bGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5A8ACA" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#5A8ACA" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E1C12" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#3A3628', fontSize: 9, fontFamily: 'monospace' }}
                axisLine={false} tickLine={false} />
              <YAxis yAxisId="weight" domain={[minW, maxW]}
                tick={{ fill: '#3A3628', fontSize: 9, fontFamily: 'monospace' }}
                axisLine={false} tickLine={false} tickFormatter={v => `${v}`} />
              {(view === 'bodyfat' || view === 'both') && (
                <YAxis yAxisId="bf" orientation="right" domain={[0, 30]}
                  tick={{ fill: '#3A3628', fontSize: 9, fontFamily: 'monospace' }}
                  axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
              )}
              <Tooltip content={<CustomTooltip />} />
              {goalWeight && (
                <ReferenceLine yAxisId="weight" y={goalWeight} stroke="#4CAF7D"
                  strokeDasharray="5 4" strokeOpacity={0.5}
                  label={{ value: `目標 ${goalWeight}kg`, position: 'insideTopLeft', fill: '#4CAF7D', fontSize: 8 }} />
              )}
              {(view === 'weight' || view === 'both') && (
                <Area yAxisId="weight" type="monotone" dataKey="weight"
                  stroke="#C9A84C" strokeWidth={2.5} fill="url(#wGrad)"
                  dot={{ fill: '#C9A84C', r: 3, strokeWidth: 0 }}
                  activeDot={{ fill: '#E8C97A', r: 5, stroke: '#C9A84C', strokeWidth: 2 }} />
              )}
              {(view === 'bodyfat' || view === 'both') && (
                <Area yAxisId="bf" type="monotone" dataKey="bodyFat"
                  stroke="#5A8ACA" strokeWidth={2} fill="url(#bGrad)"
                  dot={{ fill: '#5A8ACA', r: 3, strokeWidth: 0 }} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Weekly change bar */}
      {data.length > 1 && (
        <div style={card}>
          <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: '20px' }}>
            週次変化
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <ComposedChart data={data.slice(1)} margin={{ top: 5, right: 10, bottom: 0, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E1C12" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#3A3628', fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#3A3628', fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="#3A3828" />
              <Bar dataKey="change" radius={[3, 3, 0, 0]}>
                {data.slice(1).map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={(entry.change ?? 0) < 0 ? '#4CAF7D' : '#C96B4C'}
                  />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
