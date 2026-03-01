'use client';
// src/components/report/ReportClient.tsx

import { useState } from 'react';
import { Profile, WeeklyLog, AIReport, AIJob } from '@/types/database';

interface Props {
  profile: Profile | null;
  logs: WeeklyLog[];
  reports: AIReport[];
  pendingJob: AIJob | null;
}

const PACE_LABEL: Record<string, string> = {
  OK: '適正ペース', TOO_FAST: 'ペース速すぎ',
  TOO_SLOW: 'ペース遅め', PLATEAU: '停滞中', DATA_INSUFFICIENT: 'データ不足',
};
const PACE_COLOR: Record<string, string> = {
  OK: '#4CAF7D', TOO_FAST: '#C96B4C', TOO_SLOW: '#EAB308', PLATEAU: '#EAB308', DATA_INSUFFICIENT: '#5A5448',
};
const TREND_LABEL: Record<string, string> = {
  IMPROVING: '改善中', STABLE: '安定', DECLINING: '低下傾向', UNKNOWN: '不明',
};
const TREND_COLOR: Record<string, string> = {
  IMPROVING: '#4CAF7D', STABLE: '#C9A84C', DECLINING: '#C96B4C', UNKNOWN: '#5A5448',
};

export default function ReportClient({ logs, reports, pendingJob }: Props) {
  const [selectedLogId, setSelectedLogId] = useState<string>(logs[0]?.id ?? '');

  const reportMap = Object.fromEntries(reports.map(r => [r.log_id, r]));
  const selectedLog = logs.find(l => l.id === selectedLogId);
  const report = selectedLog ? reportMap[selectedLog.id] : null;

  const card: React.CSSProperties = {
    background: '#111009',
    border: '1px solid rgba(255,255,255,0.055)',
    borderRadius: '14px', padding: '20px', marginBottom: '13px',
  };
  const label: React.CSSProperties = {
    fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em',
    textTransform: 'uppercase', marginBottom: '12px',
  };

  return (
    <div style={{ padding: '26px', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '25px', fontWeight: 300, color: '#F4EFE6', marginBottom: '4px' }}>
          AI Report
        </h1>
        <p style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>
          週次AI評価レポート · GPT-4o powered
        </p>
      </div>

      {/* Log selector */}
      <div style={{ ...card, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ ...label, marginBottom: 0, alignSelf: 'center', marginRight: '4px' }}>週選択</div>
        {logs.map(log => {
          const hasReport = !!reportMap[log.id];
          const isSelected = log.id === selectedLogId;
          return (
            <button key={log.id} onClick={() => setSelectedLogId(log.id)}
              style={{
                padding: '6px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer',
                fontSize: '11px', fontFamily: 'monospace',
                background: isSelected ? '#C9A84C' : 'rgba(255,255,255,0.04)',
                color: isSelected ? '#0A0806' : hasReport ? '#A89F8C' : '#3A3828',
              }}>
              {log.log_date} {hasReport ? '✦' : '·'}
            </button>
          );
        })}
      </div>

      {/* Pending state */}
      {pendingJob && selectedLogId === logs[0]?.id && (
        <div style={{
          padding: '16px 20px',
          background: 'rgba(201,168,76,0.06)',
          border: '1px solid rgba(201,168,76,0.2)',
          borderRadius: '12px', marginBottom: '13px',
          fontSize: '13px', color: '#A89F8C', display: 'flex', alignItems: 'center', gap: '12px',
        }}>
          <span style={{ fontSize: '20px' }}>⏳</span>
          <div>
            <div style={{ fontWeight: 500, color: '#C9A84C', marginBottom: '3px' }}>AI評価を生成中です</div>
            <div style={{ fontSize: '11px' }}>最大30秒かかります。完了後にページを更新してください。</div>
          </div>
        </div>
      )}

      {!report && !pendingJob && (
        <div style={{
          ...card, textAlign: 'center', padding: '40px 20px', color: '#5A5448', fontSize: '13px',
        }}>
          この週のAI評価はまだ生成されていません
        </div>
      )}

      {report && (
        <>
          {/* Pace + Overall */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '13px', marginBottom: '13px' }}>
            <div style={{
              ...card, marginBottom: 0,
              background: `${PACE_COLOR[report.pace_status]}10`,
              border: `1px solid ${PACE_COLOR[report.pace_status]}33`,
            }}>
              <div style={label}>Pace Status</div>
              <div style={{
                fontFamily: 'Georgia, serif', fontSize: '28px', fontWeight: 400,
                color: PACE_COLOR[report.pace_status], marginBottom: '10px',
              }}>
                {PACE_LABEL[report.pace_status]}
              </div>
              <div style={{ fontSize: '12px', color: '#A89F8C', lineHeight: 1.7 }}>
                {report.pace_message}
              </div>
            </div>

            <div style={{ ...card, marginBottom: 0 }}>
              <div style={label}>Projections</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <StatRow name="現在体重" value={`${selectedLog?.weight_kg} kg`} />
                <StatRow name="大会日予測体重"
                  value={report.projection_weight_kg != null ? `${report.projection_weight_kg} kg` : '—'} />
                <StatRow name="目標との差"
                  value={report.goal_gap_kg != null ? `${report.goal_gap_kg > 0 ? '+' : ''}${report.goal_gap_kg} kg` : '—'}
                  color={report.goal_gap_kg != null && report.goal_gap_kg <= 0 ? '#4CAF7D' : '#C96B4C'} />
                <StatRow name="ペース達成" value={report.on_track ? '✓ 達成見込み' : '× 要介入'}
                  color={report.on_track ? '#4CAF7D' : '#C96B4C'} />
              </div>
            </div>
          </div>

          {/* Photo evaluation */}
          {report.photo_evaluation && (
            <div style={{ ...card }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={label}>Photo Evaluation</div>
                {report.condition_trend && (
                  <div style={{
                    padding: '3px 10px', borderRadius: '20px', fontSize: '10px',
                    background: `${TREND_COLOR[report.condition_trend]}15`,
                    color: TREND_COLOR[report.condition_trend],
                    border: `1px solid ${TREND_COLOR[report.condition_trend]}30`,
                    fontFamily: 'monospace',
                  }}>
                    {TREND_LABEL[report.condition_trend]}
                  </div>
                )}
              </div>
              <div style={{ fontSize: '13px', color: '#A89F8C', lineHeight: 1.8 }}>
                {report.photo_evaluation}
              </div>
            </div>
          )}

          {/* Action Plan */}
          <div style={{ ...card }}>
            <div style={label}>2週間アクションプラン</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '14px' }}>
              <PlanCard emoji="🔥" name="摂取カロリー"
                value={`${report.action_plan.target_kcal_per_day.toLocaleString()}`} unit="kcal/day" />
              <PlanCard emoji="🏃" name="有酸素"
                value={`${report.action_plan.cardio_sessions_per_week}回`}
                unit={`× ${report.action_plan.cardio_minutes_per_session} min`} />
              <PlanCard emoji="💪" name="重点部位"
                value={report.action_plan.priority_muscle_groups.join(' · ')} />
            </div>
            <div style={{
              padding: '12px 14px',
              background: 'rgba(255,255,255,0.025)', borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.06)',
              fontSize: '12px', color: '#5A5448', lineHeight: 1.7, marginBottom: '10px',
            }}>
              <span style={{ color: '#C9A84C', marginRight: '6px' }}>根拠</span>
              {report.action_plan.reason}
            </div>
            {report.action_plan.notes && (
              <div style={{
                padding: '12px 14px',
                background: 'rgba(201,168,76,0.05)', borderRadius: '10px',
                border: '1px solid rgba(201,168,76,0.15)',
                fontSize: '12px', color: '#A89F8C', lineHeight: 1.7,
              }}>
                <span style={{ color: '#C9A84C', marginRight: '6px' }}>💡</span>
                {report.action_plan.notes}
              </div>
            )}
          </div>

          {/* Overall comment */}
          <div style={{ ...card }}>
            <div style={label}>コーチからのメッセージ</div>
            <div style={{
              fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 300,
              lineHeight: 2, color: '#D4C8B0',
            }}>
              "{report.overall_comment}"
            </div>
            <div style={{ fontSize: '10px', color: '#3A3828', marginTop: '10px', fontFamily: 'monospace' }}>
              — {report.model_used} · {new Date(report.generated_at).toLocaleString('ja-JP')}
            </div>
          </div>

          {/* Risk flags */}
          {report.risk_flags.length > 0 && (
            <div style={{
              ...card,
              background: 'rgba(201,107,76,0.08)',
              border: '1px solid rgba(201,107,76,0.25)',
            }}>
              <div style={{ ...label, color: '#C96B4C' }}>⚠ リスクフラグ</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {report.risk_flags.map((flag, i) => (
                  <div key={i} style={{
                    padding: '8px 12px', background: 'rgba(201,107,76,0.1)', borderRadius: '8px',
                    fontSize: '12px', color: '#C96B4C', fontFamily: 'monospace',
                  }}>
                    {flag}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatRow({ name, value, color }: { name: string; value: string; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: '11px', color: '#5A5448', fontFamily: 'monospace' }}>{name}</span>
      <span style={{ fontSize: '14px', fontFamily: 'Georgia, serif', color: color ?? '#F4EFE6' }}>{value}</span>
    </div>
  );
}

function PlanCard({ emoji, name, value, unit }: { emoji: string; name: string; value: string; unit?: string }) {
  return (
    <div style={{
      background: '#201D14', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: '12px', padding: '14px',
    }}>
      <div style={{ fontSize: '20px', marginBottom: '8px' }}>{emoji}</div>
      <div style={{ fontSize: '9px', color: '#5A5448', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: '4px' }}>{name}</div>
      <div style={{ fontFamily: 'Georgia, serif', fontSize: '18px', color: '#F4EFE6', lineHeight: 1.2 }}>{value}</div>
      {unit && <div style={{ fontSize: '10px', color: '#5A5448', marginTop: '3px' }}>{unit}</div>}
    </div>
  );
}
