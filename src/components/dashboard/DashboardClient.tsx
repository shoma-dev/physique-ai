'use client';
// src/components/dashboard/DashboardClient.tsx

import { useRouter } from 'next/navigation';
import { DashboardData } from '@/types/database';
import WeightChart from '@/components/chart/WeightChart';

interface Props {
  data: DashboardData;
}

const PACE_LABEL: Record<string, string> = {
  OK: '適正ペース', TOO_FAST: 'ペース速すぎ',
  TOO_SLOW: 'ペース遅め', PLATEAU: '停滞中', DATA_INSUFFICIENT: 'データ不足',
};
const PACE_COLOR: Record<string, string> = {
  OK: '#4CAF7D', TOO_FAST: '#C96B4C', TOO_SLOW: '#EAB308',
  PLATEAU: '#EAB308', DATA_INSUFFICIENT: '#5A5448',
};

export default function DashboardClient({ data }: Props) {
  const router = useRouter();
  const { profile, latestLog, latestReport, recentLogs, weeksToCompetition, pendingJob, subscription } = data;

  const isPro = subscription &&
    ['PRO', 'ELITE'].includes(subscription.plan) &&
    ['active', 'trialing'].includes(subscription.status);

  const currentWeight = latestLog?.weight_kg ?? null;
  const goalWeight = profile.goal_weight_kg;
  const gap = currentWeight != null
    ? Math.round(Math.abs(currentWeight - goalWeight) * 10) / 10
    : null;

  const card: React.CSSProperties = {
    background: '#111009', border: '1px solid rgba(255,255,255,0.055)',
    borderRadius: '14px', padding: '20px',
  };
  const secTitle: React.CSSProperties = {
    fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em', textTransform: 'uppercase',
  };
  const linkBtn: React.CSSProperties = {
    background: 'none', border: 'none', color: '#C9A84C', fontSize: '10px',
    cursor: 'pointer', fontFamily: 'monospace', letterSpacing: '0.05em',
  };

  return (
    <div style={{ padding: '26px', maxWidth: '1100px', margin: '0 auto' }}>

      {/* KPI cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '11px', marginBottom: '20px' }}>
        <KpiCard label="現在体重"
          value={currentWeight != null ? `${currentWeight}` : '—'} unit="kg"
          sub={gap != null ? `目標まで ${gap} kg` : '—'} />
        <KpiCard label="目標体重" value={`${goalWeight}`} unit="kg"
          sub="Men's Physique" />
        <KpiCard label="体脂肪率"
          value={latestLog?.body_fat_pct != null ? `${latestLog.body_fat_pct}` : '—'} unit="%"
          sub="自己計測" />
        <KpiCard label="大会まで" value={`${weeksToCompetition}`} unit="wk"
          sub={profile.competition_date} gold />
      </div>

      {/* Chart + Status */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '13px', marginBottom: '20px' }}>
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={secTitle}>体重推移</div>
            <button onClick={() => router.push('/graph')} style={linkBtn}>詳細 →</button>
          </div>
          <WeightChart logs={recentLogs} goalWeight={goalWeight} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
          {/* Generating */}
          {pendingJob && (
            <div style={{
              padding: '14px 16px', background: 'rgba(201,168,76,0.06)',
              border: '1px solid rgba(201,168,76,0.2)', borderRadius: '12px',
              fontSize: '12px', color: '#A89F8C', display: 'flex', alignItems: 'center', gap: '10px',
            }}>
              <span style={{ fontSize: '18px' }}>⏳</span>
              AI評価を生成中です。完了後にページを更新してください。
            </div>
          )}

          {/* Pace status */}
          {latestReport ? (
            <div style={{
              padding: '16px',
              background: `${PACE_COLOR[latestReport.pace_status]}12`,
              border: `1px solid ${PACE_COLOR[latestReport.pace_status]}35`,
              borderRadius: '12px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '9px' }}>
                <span style={{ fontSize: '19px' }}>
                  {latestReport.pace_status === 'OK' ? '✓' : latestReport.pace_status === 'TOO_FAST' ? '⚡' : '⚠'}
                </span>
                <div>
                  <div style={{
                    fontFamily: 'Georgia, serif', fontSize: '17px', fontWeight: 600,
                    color: PACE_COLOR[latestReport.pace_status],
                  }}>
                    {PACE_LABEL[latestReport.pace_status]}
                  </div>
                  <div style={{ fontFamily: 'monospace', fontSize: '9px', color: '#5A5448', marginTop: '2px' }}>
                    {latestReport.on_track ? '✓ 大会ペース達成中' : '要介入'}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '12px', color: '#A89F8C', lineHeight: 1.7 }}>
                {latestReport.pace_message}
              </div>
            </div>
          ) : !pendingJob && (
            <div style={{
              padding: '20px', background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.055)', borderRadius: '12px',
              fontSize: '13px', color: '#5A5448', textAlign: 'center', lineHeight: 1.7,
            }}>
              今週のログを入力するとAI評価が生成されます
            </div>
          )}

          {/* Photo alert */}
          {!latestLog?.photo_id && isPro && (
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: '10px',
              padding: '11px 13px', background: 'rgba(201,168,76,0.08)',
              border: '1px solid rgba(201,168,76,0.2)', borderRadius: '10px',
              fontSize: '12px', color: '#A89F8C',
            }}>
              <span style={{ color: '#C9A84C', flexShrink: 0 }}>!</span>
              今週の<strong style={{ color: '#C9A84C' }}>進捗写真が未入力</strong>です。AI評価の精度が上がります。
            </div>
          )}

          <button onClick={() => router.push('/log')} style={{
            width: '100%', padding: '13px', borderRadius: '9px', border: 'none',
            background: 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
            color: '#0A0806', fontSize: '14px', fontWeight: 500,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>
            + 今週のログを入力する
          </button>
        </div>
      </div>

      {/* Action plan */}
      {latestReport?.action_plan && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '17px' }}>
            <div style={secTitle}>今週のアクションプラン</div>
            <button onClick={() => router.push('/report')} style={linkBtn}>詳細レポート →</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '14px' }}>
            <PlanItem emoji="🔥" name="摂取カロリー"
              value={`${latestReport.action_plan.target_kcal_per_day.toLocaleString()}`}
              unit="kcal / day" />
            <PlanItem emoji="🏃" name="有酸素運動"
              value={`${latestReport.action_plan.cardio_sessions_per_week}回`}
              unit={`× ${latestReport.action_plan.cardio_minutes_per_session} min`} />
            <PlanItem emoji="💪" name="重点部位"
              value={latestReport.action_plan.priority_muscle_groups.join(' · ')} />
          </div>
          {latestReport.action_plan.notes && (
            <div style={{
              padding: '11px 13px', background: '#201D14',
              borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)',
              fontSize: '12px', color: '#5A5448', lineHeight: 1.65,
            }}>
              💡 {latestReport.action_plan.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, unit, sub, gold }: {
  label: string; value: string; unit: string; sub: string; gold?: boolean;
}) {
  return (
    <div style={{
      background: gold ? 'linear-gradient(135deg, rgba(201,168,76,0.07), rgba(201,168,76,0.02))' : '#111009',
      border: gold ? '1px solid rgba(201,168,76,0.22)' : '1px solid rgba(255,255,255,0.055)',
      borderRadius: '14px', padding: '20px',
    }}>
      <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.18em', textTransform: 'uppercase', marginBottom: '9px' }}>
        {label}
      </div>
      <div style={{ fontFamily: 'Georgia, serif', fontSize: '34px', fontWeight: 300, lineHeight: 1, color: gold ? '#E8C97A' : '#F4EFE6' }}>
        {value}
        <span style={{ fontSize: '13px', color: gold ? '#C9A84C' : '#5A5448', fontFamily: 'Outfit, sans-serif', marginLeft: '2px' }}>
          {unit}
        </span>
      </div>
      <div style={{ fontFamily: 'monospace', fontSize: '10px', marginTop: '7px', color: '#5A5448' }}>{sub}</div>
    </div>
  );
}

function PlanItem({ emoji, name, value, unit }: {
  emoji: string; name: string; value: string; unit?: string;
}) {
  return (
    <div style={{
      background: '#201D14', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: '12px', padding: '15px',
    }}>
      <div style={{ fontSize: '20px', marginBottom: '9px' }}>{emoji}</div>
      <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: '5px' }}>{name}</div>
      <div style={{ fontFamily: 'Georgia, serif', fontSize: '20px', fontWeight: 400, lineHeight: 1.2, color: '#F4EFE6' }}>
        {value}
        {unit && <span style={{ fontSize: '10px', color: '#5A5448', fontFamily: 'Outfit, sans-serif', marginLeft: '4px' }}>{unit}</span>}
      </div>
    </div>
  );
}
