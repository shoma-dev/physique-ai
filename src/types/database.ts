// src/types/database.ts
// Physique AI Coach — データベース型定義

// ─── Enums ───────────────────────────────────────────────────────────────────

export type PaceStatus =
  | 'OK'
  | 'TOO_FAST'
  | 'TOO_SLOW'
  | 'PLATEAU'
  | 'DATA_INSUFFICIENT';

export type ConditionTrend =
  | 'IMPROVING'
  | 'STABLE'
  | 'DECLINING'
  | 'UNKNOWN';

export type SubscriptionPlan = 'FREE' | 'PRO' | 'ELITE';

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'inactive';

export type AIJobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type EvaluationType = 'TYPE_A' | 'TYPE_B';

// ─── Action Plan ──────────────────────────────────────────────────────────────

export interface ActionPlan {
  target_kcal_per_day: number;
  cardio_sessions_per_week: number;
  cardio_minutes_per_session: number;
  priority_muscle_groups: string[];
  reason: string;
  notes: string | null;
}

// ─── Tables ──────────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  display_name: string;
  height_cm: number;
  competition_date: string; // ISO date string YYYY-MM-DD
  goal_weight_kg: number;
  goal_body_fat_pct: number | null;
  category: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface WeeklyLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  weight_kg: number;
  body_fat_pct: number | null;
  photo_id: string | null;
  subjective_note: string | null;
  weeks_to_competition: number;
  created_at: string;
  updated_at: string;
}

export interface AIReport {
  id: string;
  log_id: string;
  user_id: string;
  pace_status: PaceStatus;
  pace_message: string;
  projection_weight_kg: number | null;
  goal_gap_kg: number | null;
  on_track: boolean | null;
  photo_evaluation: string | null;
  condition_trend: ConditionTrend | null;
  action_plan: ActionPlan;
  overall_comment: string;
  risk_flags: string[];
  model_used: string;
  generated_at: string;
}

export interface Photo {
  id: string;
  user_id: string;
  storage_path: string;
  original_filename: string | null;
  mime_type: string;
  size_bytes: number;
  taken_at: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  trial_ends_at: string | null;
  current_period_ends_at: string | null;
  canceled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIJob {
  id: string;
  log_id: string;
  user_id: string;
  status: AIJobStatus;
  evaluation_type: EvaluationType;
  retry_count: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

// ─── Extended / Joined Types ──────────────────────────────────────────────────

/** weekly_logs + 最新のai_reports を結合したダッシュボード用型 */
export interface WeeklyLogWithReport extends WeeklyLog {
  ai_report: AIReport | null;
  photo: Photo | null;
}

/** ダッシュボード表示用の集計型 */
export interface DashboardData {
  profile: Profile;
  subscription: Subscription | null;
  latestLog: WeeklyLogWithReport | null;
  recentLogs: WeeklyLog[];   // 直近12週分（グラフ用）
  latestReport: AIReport | null;
  weeksToCompetition: number;
  pendingJob: AIJob | null;
}
