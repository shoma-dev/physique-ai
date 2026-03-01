// src/lib/supabase/server.ts
// サーバー（Server Components / API Routes）用 Supabase クライアント

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/** Server Components / Route Handlers で使う通常クライアント（RLS有効）*/
export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component から呼ばれた場合は無視（読み取り専用）
          }
        },
      },
    }
  );
}

/** バックエンド専用：RLSをバイパスする管理者クライアント（APIルートのみ）*/
export function createServiceClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // サーバーサイドのみ
    {
      cookies: {
        getAll() { return []; },
        setAll() {},
      },
    }
  );
}
