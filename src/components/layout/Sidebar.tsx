'use client';
// src/components/layout/Sidebar.tsx

import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const NAV = [
  { href: '/dashboard', icon: '◈', label: 'Dashboard' },
  { href: '/log', icon: '+', label: 'Weekly Log' },
  { href: '/report', icon: '✦', label: 'AI Report' },
  { href: '/photos', icon: '⊞', label: 'Photos' },
  { href: '/graph', icon: '∿', label: 'Weight Graph' },
];

interface Props {
  weeksToCompetition?: number;
  competitionDate?: string;
  displayName?: string;
}

export default function Sidebar({ weeksToCompetition, competitionDate, displayName }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  return (
    <aside style={{
      width: '216px', background: '#111009',
      borderRight: '1px solid rgba(255,255,255,0.055)',
      display: 'flex', flexDirection: 'column',
      flexShrink: 0, position: 'relative',
      height: '100vh', overflowY: 'auto',
    }}>
      {/* Gold border accent */}
      <div style={{
        position: 'absolute', right: 0, top: 0, bottom: 0, width: '1px',
        background: 'linear-gradient(180deg, transparent 0%, rgba(201,168,76,0.2) 20%, rgba(201,168,76,0.2) 80%, transparent 100%)',
        zIndex: 1,
      }} />

      {/* Brand */}
      <div style={{ padding: '22px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.055)' }}>
        <div style={{
          fontFamily: 'Georgia, serif', fontSize: '19px', fontWeight: 600,
          letterSpacing: '0.14em', color: '#E8C97A',
        }}>
          PHYSIQUE
        </div>
        <div style={{
          fontSize: '9px', color: '#5A5448', letterSpacing: '0.22em',
          textTransform: 'uppercase', marginTop: '4px',
        }}>
          AI Performance Coach
        </div>
      </div>

      {/* Nav */}
      <div style={{ padding: '8px', flex: 1 }}>
        <NavSection label="Main">
          {NAV.slice(0, 3).map(item => (
            <NavItem key={item.href} {...item} active={pathname === item.href}
              onClick={() => router.push(item.href)} />
          ))}
        </NavSection>
        <NavSection label="Progress">
          {NAV.slice(3).map(item => (
            <NavItem key={item.href} {...item} active={pathname === item.href}
              onClick={() => router.push(item.href)} />
          ))}
        </NavSection>

        {/* Competition Timer */}
        {weeksToCompetition != null && (
          <div style={{
            margin: '14px 2px 0',
            background: 'rgba(201,168,76,0.08)',
            border: '1px solid rgba(201,168,76,0.2)',
            borderRadius: '11px', padding: '14px 16px',
          }}>
            <div style={{
              fontSize: '9px', color: '#5A5448', letterSpacing: '0.18em',
              textTransform: 'uppercase', marginBottom: '6px',
            }}>
              大会まで
            </div>
            <div style={{
              fontFamily: 'Georgia, serif', fontSize: '40px',
              fontWeight: 300, color: '#E8C97A', lineHeight: 1,
            }}>
              {weeksToCompetition}
            </div>
            <div style={{ fontSize: '11px', color: '#A89F8C', marginTop: '2px' }}>weeks remaining</div>
            {competitionDate && (
              <div style={{
                fontSize: '10px', color: '#5A5448', marginTop: '9px',
                paddingTop: '9px', borderTop: '1px solid rgba(201,168,76,0.2)',
                fontFamily: 'monospace', letterSpacing: '0.05em',
              }}>
                {competitionDate}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.055)', padding: '8px' }}>
        <NavItem href="/settings" icon="⚙" label="Settings"
          active={pathname === '/settings'} onClick={() => router.push('/settings')} />
        <NavItem href="#" icon="→" label="Sign Out"
          active={false} onClick={handleSignOut} />
      </div>
    </aside>
  );
}

function NavSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{
        fontSize: '9px', color: '#3A3828', letterSpacing: '0.2em',
        textTransform: 'uppercase', padding: '14px 12px 5px',
      }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: {
  href: string; icon: string; label: string; active: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '10px',
        padding: '9px 12px', width: '100%', borderRadius: '8px',
        cursor: 'pointer',
        color: active ? '#C9A84C' : '#5A5448',
        background: active ? 'rgba(201,168,76,0.08)' : 'transparent',
        border: 'none', textAlign: 'left', fontSize: '13px',
        fontFamily: 'inherit', fontWeight: 400,
        position: 'relative',
        margin: '1px 0',
      }}
    >
      {active && (
        <div style={{
          position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
          width: '2px', height: '16px', background: '#C9A84C',
          borderRadius: '0 2px 2px 0',
        }} />
      )}
      <span style={{ width: '14px', textAlign: 'center', fontSize: '13px', flexShrink: 0 }}>{icon}</span>
      {label}
    </button>
  );
}
