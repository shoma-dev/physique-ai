'use client';
// src/app/auth/login/page.tsx
// ログイン画面 — メール/パスワード + Google OAuth

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const supabase = createClient();

  // Google OAuth ログイン
  async function handleGoogleLogin() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback?next=${next}`,
      },
    });
    if (error) setError(error.message);
    setLoading(false);
  }

  // メール/パスワード
  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/api/auth/callback`,
        },
      });
      if (error) {
        setError(error.message);
      } else {
        setMessage('確認メールを送信しました。メールボックスをご確認ください。');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
      } else {
        router.push(next);
        router.refresh();
      }
    }
    setLoading(false);
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0A0806',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Outfit', sans-serif",
    }}>
      <div style={{ width: '380px', padding: '0 20px' }}>

        {/* Brand */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{
            fontFamily: 'Georgia, serif',
            fontSize: '12px',
            letterSpacing: '0.3em',
            color: '#C9A84C',
            textTransform: 'uppercase',
            marginBottom: '10px',
          }}>
            PHYSIQUE AI
          </div>
          <h1 style={{
            fontFamily: 'Georgia, serif',
            fontSize: '30px',
            fontWeight: 300,
            color: '#F4EFE6',
            marginBottom: '6px',
          }}>
            {isSignUp ? 'アカウント作成' : 'ログイン'}
          </h1>
          <p style={{ fontSize: '12px', color: '#5A5448', fontFamily: 'monospace' }}>
            フィジーク大会特化 AIコーチ · 14日間無料トライアル
          </p>
        </div>

        {/* Error / Message */}
        {error && (
          <div style={{
            padding: '12px 14px',
            background: 'rgba(201,107,76,0.1)',
            border: '1px solid rgba(201,107,76,0.25)',
            borderRadius: '8px',
            fontSize: '12px',
            color: '#C96B4C',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}
        {message && (
          <div style={{
            padding: '12px 14px',
            background: 'rgba(76,175,125,0.1)',
            border: '1px solid rgba(76,175,125,0.25)',
            borderRadius: '8px',
            fontSize: '12px',
            color: '#4CAF7D',
            marginBottom: '16px',
          }}>
            {message}
          </div>
        )}

        {/* Google Button */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px',
            borderRadius: '9px',
            border: '1px solid rgba(255,255,255,0.09)',
            background: '#181610',
            color: '#A89F8C',
            fontSize: '13px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            marginBottom: '16px',
            transition: 'border-color 0.15s',
          }}
        >
          <span style={{ fontSize: '15px', fontWeight: 500 }}>G</span>
          Googleでログイン
        </button>

        {/* Divider */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '16px',
          color: '#5A5448',
          fontSize: '11px',
          letterSpacing: '0.1em',
        }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.055)' }} />
          <span>or</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.055)' }} />
        </div>

        {/* Email Form */}
        <form onSubmit={handleEmailAuth}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{
              display: 'block',
              fontSize: '9px',
              color: '#5A5448',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              marginBottom: '7px',
            }}>
              メールアドレス
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="athlete@example.com"
              required
              style={{
                width: '100%',
                padding: '10px 13px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.09)',
                background: '#201D14',
                color: '#F4EFE6',
                fontSize: '14px',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block',
              fontSize: '9px',
              color: '#5A5448',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              marginBottom: '7px',
            }}>
              パスワード
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={8}
              style={{
                width: '100%',
                padding: '10px 13px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.09)',
                background: '#201D14',
                color: '#F4EFE6',
                fontSize: '14px',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px 24px',
              borderRadius: '9px',
              border: 'none',
              background: 'linear-gradient(135deg, #C9A84C, #9B7A2E)',
              color: '#0A0806',
              fontSize: '15px',
              fontWeight: 500,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              fontFamily: 'inherit',
              marginBottom: '12px',
            }}
          >
            {loading ? '処理中...' : (isSignUp ? 'アカウントを作成' : 'ログイン')}
          </button>
        </form>

        {/* Toggle sign up / login */}
        <div style={{ textAlign: 'center', marginTop: '12px' }}>
          <button
            onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
            style={{
              background: 'none',
              border: 'none',
              color: '#C9A84C',
              fontSize: '12px',
              cursor: 'pointer',
              fontFamily: 'monospace',
              letterSpacing: '0.05em',
            }}
          >
            {isSignUp ? 'すでにアカウントをお持ちの方はこちら' : 'アカウントをお持ちでない方はこちら'}
          </button>
        </div>

        <p style={{
          fontSize: '10px',
          color: '#3A3828',
          textAlign: 'center',
          marginTop: '24px',
          lineHeight: 1.7,
          fontFamily: 'monospace',
        }}>
          ログインすることでプライバシーポリシー・利用規約に同意したものとみなします。
        </p>
      </div>
    </div>
  );
}
