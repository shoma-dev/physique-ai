-- supabase/migrations/001_initial_schema.sql
-- Physique AI Coach — 初期スキーマ
-- 実行: supabase db push

-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── updated_at トリガー関数（共通）────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── profiles ──────────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id                    uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  display_name          text NOT NULL DEFAULT 'athlete'
                          CHECK (char_length(display_name) BETWEEN 2 AND 30),
  height_cm             numeric(5,1)
                          CHECK (height_cm BETWEEN 100 AND 250),
  competition_date      date,
  goal_weight_kg        numeric(5,1)
                          CHECK (goal_weight_kg BETWEEN 30 AND 150),
  goal_body_fat_pct     numeric(4,1)
                          CHECK (goal_body_fat_pct BETWEEN 3 AND 40),
  category              text NOT NULL DEFAULT 'PHYSIQUE',
  onboarding_completed  boolean NOT NULL DEFAULT false,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_own" ON public.profiles
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- auth.users 作成時に profiles を自動生成
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', 'athlete')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── photos ────────────────────────────────────────────────────────────────────
CREATE TABLE public.photos (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  storage_path      text NOT NULL,
  original_filename text,
  mime_type         text NOT NULL,
  size_bytes        integer NOT NULL
                      CHECK (size_bytes <= 10485760),  -- 10MB
  taken_at          date,
  created_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "photos_own" ON public.photos
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── weekly_logs ───────────────────────────────────────────────────────────────
CREATE TABLE public.weekly_logs (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  log_date              date NOT NULL CHECK (log_date <= CURRENT_DATE),
  weight_kg             numeric(5,1) NOT NULL CHECK (weight_kg BETWEEN 30 AND 200),
  body_fat_pct          numeric(4,1) CHECK (body_fat_pct BETWEEN 3 AND 50),
  photo_id              uuid REFERENCES public.photos ON DELETE SET NULL,
  subjective_note       text CHECK (char_length(subjective_note) <= 500),
  weeks_to_competition  integer NOT NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, log_date)
);

CREATE INDEX weekly_logs_user_date_idx
  ON public.weekly_logs (user_id, log_date DESC);

CREATE TRIGGER set_weekly_logs_updated_at
  BEFORE UPDATE ON public.weekly_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.weekly_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "logs_own" ON public.weekly_logs
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── ai_reports ────────────────────────────────────────────────────────────────
CREATE TABLE public.ai_reports (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_id                uuid NOT NULL UNIQUE REFERENCES public.weekly_logs ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  pace_status           text NOT NULL,
  pace_message          text NOT NULL,
  projection_weight_kg  numeric(5,1),
  goal_gap_kg           numeric(5,1),
  on_track              boolean,
  photo_evaluation      text,
  condition_trend       text,
  action_plan           jsonb NOT NULL,
  overall_comment       text NOT NULL,
  risk_flags            text[] NOT NULL DEFAULT '{}',
  model_used            text NOT NULL,
  generated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_reports_user_idx
  ON public.ai_reports (user_id, generated_at DESC);

ALTER TABLE public.ai_reports ENABLE ROW LEVEL SECURITY;
-- 閲覧は本人のみ
CREATE POLICY "reports_select_own" ON public.ai_reports
  FOR SELECT USING (auth.uid() = user_id);
-- 書き込みは service_role のみ（バックエンドワーカー）

-- ── subscriptions ─────────────────────────────────────────────────────────────
CREATE TABLE public.subscriptions (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   uuid NOT NULL UNIQUE REFERENCES public.profiles ON DELETE CASCADE,
  stripe_customer_id        text NOT NULL UNIQUE,
  stripe_subscription_id    text UNIQUE,
  plan                      text NOT NULL DEFAULT 'FREE',
  status                    text NOT NULL DEFAULT 'inactive',
  trial_ends_at             timestamptz,
  current_period_ends_at    timestamptz,
  canceled_at               timestamptz,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subscriptions_select_own" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);
-- INSERT/UPDATE は service_role（Stripe Webhook）のみ

-- ── ai_jobs ───────────────────────────────────────────────────────────────────
CREATE TABLE public.ai_jobs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_id            uuid NOT NULL UNIQUE REFERENCES public.weekly_logs ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  status            text NOT NULL DEFAULT 'pending',
  evaluation_type   text NOT NULL,
  retry_count       integer NOT NULL DEFAULT 0,
  error_message     text,
  started_at        timestamptz,
  completed_at      timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_jobs_pending_idx
  ON public.ai_jobs (status, created_at)
  WHERE status = 'pending';

ALTER TABLE public.ai_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "jobs_select_own" ON public.ai_jobs
  FOR SELECT USING (auth.uid() = user_id);
-- INSERT/UPDATE は service_role のみ
