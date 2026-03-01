'use client';
// src/components/chart/WeightChart.tsx
// 体重推移グラフ（Recharts）

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer, Area, AreaChart,
} from 'recharts';
import { WeeklyLog } from '@/types/database';
import { format } from 'date-fns';


interface Props {
  logs: WeeklyLog[];
  goalWeight: number;
  height?: number;
}

export default function WeightChart({ logs, goalWeight, height = 140 }: Props) {
  const data = logs.map(log => ({
    date: format(new Date(log.log_date), 'M/d'),
    weight: log.weight_kg,
    bodyFat: log.body_fat_pct,
  }));

  const weights = data.map(d => d.weight);
  const minWeight = Math.min(...weights, goalWeight) - 1;
  const maxWeight = Math.max(...weights) + 0.5;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{
        background: '#1A1810',
        border: '1px solid rgba(201,168,76,0.2)',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '11px',
        fontFamily: 'monospace',
      }}>
        <div style={{ color: '#5A5448', marginBottom: '4px' }}>{label}</div>
        <div style={{ color: '#E8C97A' }}>{payload[0]?.value} kg</div>
        {payload[0]?.payload?.bodyFat && (
          <div style={{ color: '#5A8ACA' }}>{payload[0].payload.bodyFat} %</div>
        )}
      </div>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
        <defs>
          <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9A84C" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#C9A84C" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1E1C12" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fill: '#3A3628', fontSize: 9, fontFamily: 'monospace' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[minWeight, maxWeight]}
          tick={{ fill: '#3A3628', fontSize: 9, fontFamily: 'monospace' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={v => `${v}`}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine
          y={goalWeight}
          stroke="#4CAF7D"
          strokeDasharray="5 4"
          strokeOpacity={0.5}
          label={{ value: `目標 ${goalWeight}`, position: 'insideTopLeft', fill: '#4CAF7D', fontSize: 8 }}
        />
        <Area
          type="monotone"
          dataKey="weight"
          stroke="#C9A84C"
          strokeWidth={2.5}
          fill="url(#goldGrad)"
          dot={{ fill: '#C9A84C', r: 3, strokeWidth: 0 }}
          activeDot={{ fill: '#E8C97A', r: 5, stroke: '#C9A84C', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
