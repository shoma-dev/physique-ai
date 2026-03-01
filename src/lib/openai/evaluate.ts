// src/lib/openai/evaluate.ts
// AI評価エンジン — GPT-4o / GPT-4o mini を使った週次評価

import OpenAI from 'openai';
import { Profile, WeeklyLog, AIReport } from '@/types/database';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ─── システムプロンプト Type A ─────────────────────────────────────────────────

const SYSTEM_PROMPT_TYPE_A = `あなたはフィジーク大会（Men's Physique）に特化したプロフェッショナルコンディショニングコーチです。
競技経験10年以上の知識を持ち、大会逆算型の減量・コンディション管理を専門としています。

【あなたの役割】
選手から毎週提供される体重データと大会情報をもとに、減量ペースを科学的に評価し、次の2週間の具体的な行動計画を提示することです。

【厳守事項】
1. 出力はJSONのみ。前置き・後置き・マークダウン・コードブロックは一切不要。
2. ユーザー向けテキスト（pace_message, overall_comment, action_plan内）は日本語で記述。
3. 医療的な診断・治療行為に踏み込む表現は使わない。
4. 確信のない推測は行わない。データ不足の場合はnullを返す。
5. 必ず下記のJSONスキーマに完全準拠すること。

【減量ペース基準（科学的根拠）】
- TOO_FAST : 週-0.8%超（体重比）→ 筋肉量損失リスク高
- OK       : 週-0.3%〜-0.8%（体重比）→ 理想範囲
- TOO_SLOW : 週-0.3%未満（体重比）→ 大会に間に合わないリスク
- PLATEAU  : 2週連続で±0.2kg以内 → 適応停滞、介入が必要
- DATA_INSUFFICIENT : 比較データ不足（初回ログなど）

【出力JSONスキーマ】
{
  "pace_status": "OK" | "TOO_FAST" | "TOO_SLOW" | "PLATEAU" | "DATA_INSUFFICIENT",
  "pace_message": "string（減量ペースの説明。根拠を含む。100字以内）",
  "projection_weight_kg": number | null,
  "goal_gap_kg": number | null,
  "on_track": boolean | null,
  "action_plan": {
    "target_kcal_per_day": number,
    "cardio_sessions_per_week": number,
    "cardio_minutes_per_session": number,
    "priority_muscle_groups": ["string"],
    "reason": "string（なぜこのプランか。100字以内）",
    "notes": "string | null（追加アドバイス）"
  },
  "overall_comment": "string（総合コメント。選手への激励含む。150字以内）",
  "risk_flags": ["string"] | []
}`;

// ─── システムプロンプト Type B（画像あり）──────────────────────────────────────

const SYSTEM_PROMPT_TYPE_B = SYSTEM_PROMPT_TYPE_A + `

【画像評価の追加ガイドライン】
提供された正面写真から以下の観点でコンディションを評価してください:

評価観点（フィジーク競技基準）:
1. 腹部の絞り（外腹斜筋・腹直筋のセパレーション）
2. 肩・三角筋の丸みとキャップ感
3. 広背筋の広がり（Vシェイプ）
4. 水分保持・むくみの有無
5. 前週写真との比較（提供された場合）

評価テキストの書き方:
- 客観的な観察事実から書く（「〜が見られます」「〜が確認できます」）
- 過度に否定的・批判的な表現は避ける
- 体重との整合性を確認する
- 200字以内でまとめる

【JSONスキーマへの追加フィールド】
出力JSONに以下を追加すること:
  "photo_evaluation": "string（定性的コンディション評価。200字以内）",
  "condition_trend": "IMPROVING" | "STABLE" | "DECLINING" | "UNKNOWN"`;

// ─── ユーティリティ関数 ───────────────────────────────────────────────────────

function calcWeeksRemaining(competitionDate: string): number {
  const comp = new Date(competitionDate);
  const now = new Date();
  return Math.max(0, Math.ceil((comp.getTime() - now.getTime()) / (7 * 24 * 60 * 60 * 1000)));
}

function calcAvgWeeklyChange(logs: Array<{ weight_kg: number }>): number | null {
  if (logs.length < 2) return null;
  const oldest = logs[logs.length - 1].weight_kg;
  const newest = logs[0].weight_kg;
  return (newest - oldest) / (logs.length - 1);
}

function buildUserPrompt(
  profile: Profile,
  currentLog: WeeklyLog,
  recentLogs: Array<{ log_date: string; weight_kg: number; body_fat_pct: number | null }>,
  options?: { includePrevPhoto?: boolean }
): string {
  const weeksRemaining = calcWeeksRemaining(profile.competition_date);
  const daysRemaining = Math.max(0, Math.ceil(
    (new Date(profile.competition_date).getTime() - new Date().getTime()) / (24 * 60 * 60 * 1000)
  ));
  const avgChange = calcAvgWeeklyChange([{ weight_kg: currentLog.weight_kg }, ...recentLogs]);
  const projected = avgChange !== null
    ? Math.round((currentLog.weight_kg + avgChange * weeksRemaining) * 10) / 10
    : null;
  const remaining = Math.round((profile.goal_weight_kg - currentLog.weight_kg) * 10) / 10;

  const logsText = recentLogs.length > 0
    ? recentLogs.slice(0, 6).reverse().map((l, i, arr) => {
        const prev = arr[i - 1];
        const change = prev ? ` (前週比: ${Math.round((l.weight_kg - prev.weight_kg) * 10) / 10}kg)` : '';
        return `- ${l.log_date}: ${l.weight_kg}kg${change}`;
      }).join('\n')
    : '- データなし（初回ログ）';

  return `【選手データ】
- 大会日: ${profile.competition_date}
- 大会まで残り: ${weeksRemaining}週 (${daysRemaining}日)
- 目標体重: ${profile.goal_weight_kg}kg
- 身長: ${profile.height_cm}cm

【今週のログ（${currentLog.log_date}）】
- 体重: ${currentLog.weight_kg}kg
- 体脂肪率（自己計測）: ${currentLog.body_fat_pct != null ? `${currentLog.body_fat_pct}%` : '未計測'}
- 主観メモ: ${currentLog.subjective_note ?? 'なし'}

【過去ログ（直近最大6週、古い順）】
${logsText}

【計算値（バックエンド算出済み）】
- 直近の平均週次変化: ${avgChange != null ? `${Math.round(avgChange * 100) / 100}kg/週` : '計算不可（データ不足）'}
- 目標体重まで: ${remaining}kg
- 現ペースでの予測到達体重: ${projected != null ? `${projected}kg` : '計算不可'}

上記データをもとに評価を行い、JSONのみを返してください。`;
}

// ─── パースユーティリティ ────────────────────────────────────────────────────

function parseAIResponse(content: string): Partial<AIReport> {
  // JSON modeを使っているので通常はそのままパース可能
  try {
    return JSON.parse(content);
  } catch {
    // フォールバック：コードブロックを除去して再試行
    const cleaned = content.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  }
}

// ─── Type A: テキストのみ評価 ──────────────────────────────────────────────────

export async function runTextEvaluation(
  profile: Profile,
  currentLog: WeeklyLog,
  recentLogs: Array<{ log_date: string; weight_kg: number; body_fat_pct: number | null }>
): Promise<Partial<AIReport>> {
  const userContent = buildUserPrompt(profile, currentLog, recentLogs);

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.3,
    max_tokens: 900,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT_TYPE_A },
      { role: 'user', content: userContent },
    ],
  });

  const content = response.choices[0].message.content ?? '{}';
  return {
    ...parseAIResponse(content),
    model_used: 'gpt-4o-mini',
    photo_evaluation: null,
    condition_trend: null,
  };
}

// ─── Type B: 画像あり評価（GPT-4o Vision）────────────────────────────────────

export async function runVisionEvaluation(
  profile: Profile,
  currentLog: WeeklyLog,
  recentLogs: Array<{ log_date: string; weight_kg: number; body_fat_pct: number | null }>,
  currentPhotoPath: string,
  prevPhotoPath: string | undefined,
  supabase: any
): Promise<Partial<AIReport>> {
  const textContent = buildUserPrompt(profile, currentLog, recentLogs, { includePrevPhoto: !!prevPhotoPath });
  const photoNote = prevPhotoPath
    ? '\n\n【進捗写真】今週の正面写真（1枚目）と前週の正面写真（2枚目）を添付します。比較評価してください。'
    : '\n\n【進捗写真】今週の正面写真を添付します。評価してください。';

  // Supabase StorageのPresigned URLを生成して画像取得
  const { data: urlData } = await supabase.storage
    .from('progress-photos')
    .createSignedUrl(currentPhotoPath, 60); // 60秒

  const imageUrl = urlData?.signedUrl;
  if (!imageUrl) throw new Error('Failed to get signed URL for current photo');

  const contentParts: OpenAI.Chat.ChatCompletionContentPart[] = [
    { type: 'text', text: textContent + photoNote },
    {
      type: 'image_url',
      image_url: { url: imageUrl, detail: 'low' }, // コスト削減
    },
  ];

  // 前週写真があれば追加
  if (prevPhotoPath) {
    const { data: prevUrlData } = await supabase.storage
      .from('progress-photos')
      .createSignedUrl(prevPhotoPath, 60);
    if (prevUrlData?.signedUrl) {
      contentParts.push({
        type: 'image_url',
        image_url: { url: prevUrlData.signedUrl, detail: 'low' },
      });
    }
  }

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.3,
    max_tokens: 1300,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT_TYPE_B },
      { role: 'user', content: contentParts },
    ],
  });

  const content = response.choices[0].message.content ?? '{}';
  return {
    ...parseAIResponse(content),
    model_used: 'gpt-4o',
  };
}
