# Physique AI Coach

フィジーク大会特化 AIコーチ Web アプリ

## 起動手順

### Step 1 — インストール
```bash
unzip physique-ai-starter.zip
cd physique-ai
npm install
```

### Step 2 — Supabaseプロジェクト作成

1. [supabase.com](https://supabase.com) → New Project（無料）
2. **Settings → API** から以下をコピー：
   - Project URL
   - anon / public key
   - service_role key（秘密鍵）

### Step 3 — 環境変数

```bash
cp .env.example .env.local
# .env.local を開いて値を入力
```

最低限必要な3行（画面確認だけなら）：
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Step 4 — DBテーブルを作成

**方法A（推奨・簡単）: Supabase Dashboardに貼り付ける**

1. Supabase Dashboard → **SQL Editor** → **New query**
2. `supabase/migrations/001_initial_schema.sql` の中身を全コピー
3. **Run** ボタンをクリック

**方法B: Homebrew（macOS）でCLIをインストール**
```bash
brew install supabase/tap/supabase
supabase login
supabase link --project-ref your-project-ref
supabase db push
```

> ⚠ `npm install -g supabase` は非対応。必ずbrewを使うこと。

### Step 5 — Supabase Auth設定（Google OAuth）

Supabase Dashboard → **Authentication → Providers → Google** を有効化：

1. [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
2. OAuth 2.0 クライアントIDを作成
3. 承認済みリダイレクトURI: `https://xxxx.supabase.co/auth/v1/callback`
4. Client ID と Secret を Supabase に貼り付け

Emailログインだけ使う場合はこの手順は不要。

### Step 6 — Supabase Storage設定

Supabase Dashboard → **Storage → New bucket**：
- Bucket name: `progress-photos`
- Public: **OFF**（プライベート）

### Step 7 — 起動

```bash
npm run dev
# → http://localhost:3000
```

---

## OpenAI APIを動かす（AI評価機能）

`.env.local` に追加：
```
OPENAI_API_KEY=sk-proj-...
```

ログ入力後、手動でワーカーを実行：
```
http://localhost:3000/api/jobs/worker
```
（本番ではVercel Cronが2分ごとに自動実行）

---

## Stripe決済を動かす

`.env.local` に追加：
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

ローカルでWebhookをテスト：
```bash
# Stripe CLIをインストール
brew install stripe/stripe-cli/stripe

stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

---

## プロジェクト構成

```
src/
├── app/
│   ├── (app)/                        # 認証済みページ（サイドバー付き）
│   │   ├── layout.tsx                # 共通レイアウト
│   │   ├── dashboard/page.tsx        # ダッシュボード
│   │   ├── log/page.tsx              # ログ入力
│   │   ├── report/page.tsx           # AIレポート
│   │   ├── photos/page.tsx           # 写真比較
│   │   ├── graph/page.tsx            # グラフ詳細
│   │   └── settings/page.tsx         # 設定・プラン
│   ├── auth/
│   │   ├── login/page.tsx            # ログイン
│   │   └── onboarding/page.tsx       # 初回設定
│   └── api/
│       ├── auth/callback/route.ts    # OAuthコールバック
│       ├── logs/route.ts             # ログ保存
│       ├── photos/route.ts           # 写真アップロード
│       ├── reports/route.ts          # レポート取得
│       ├── jobs/worker/route.ts      # AIワーカー（Cron）
│       └── stripe/
│           ├── checkout/route.ts     # 決済開始
│           └── webhook/route.ts      # Webhook受信
├── components/
│   ├── layout/Sidebar.tsx
│   ├── dashboard/DashboardClient.tsx
│   ├── chart/WeightChart.tsx
│   ├── chart/GraphClient.tsx
│   ├── report/ReportClient.tsx
│   ├── photos/PhotosClient.tsx
│   └── settings/SettingsClient.tsx
├── lib/
│   ├── supabase/client.ts            # ブラウザ用
│   ├── supabase/server.ts            # サーバー用
│   ├── openai/evaluate.ts            # AIプロンプトエンジン
│   └── utils/date.ts
├── types/database.ts                 # 全型定義
└── middleware.ts                     # 認証ガード
supabase/
└── migrations/001_initial_schema.sql # DBスキーマ（SQL Editor に貼り付け）
```

---

## Tech Stack

| | |
|---|---|
| Framework | Next.js 14 (App Router) |
| Auth / DB / Storage | Supabase |
| AI | OpenAI GPT-4o / GPT-4o mini |
| 決済 | Stripe |
| グラフ | Recharts |
| デプロイ | Vercel |
