import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/useAuthStore';
import { adminLogin } from '../api/endpoints';

/** PKCE helpers */
function generateVerifier(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

async function generateChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

async function keycloakRedirect(realm: 'tenant-a' | 'tenant-b') {
  const verifier = generateVerifier();
  const challenge = await generateChallenge(verifier);

  // Store verifier and realm so OAuthCallback can finish the exchange
  sessionStorage.setItem('pkce_verifier', verifier);
  sessionStorage.setItem('pkce_realm', realm);

  const keycloakUrl =
    `http://localhost:8686/realms/${realm}/protocol/openid-connect/auth?` +
    new URLSearchParams({
      client_id:             'geotenant-frontend-local',
      redirect_uri:          `${window.location.origin}/callback`,
      response_type:         'code',
      response_mode:         'fragment',
      scope:                 'openid profile',
      state:                 realm,
      code_challenge:        challenge,
      code_challenge_method: 'S256',
      nonce:                 Math.random().toString(36),
    });
  window.location.href = keycloakUrl;
}

export function LoginPage() {
  const { t } = useTranslation();
  const { loginAsAdmin } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError(t('auth.allFields'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await adminLogin({ email: email.trim(), password: password.trim() });
      loginAsAdmin(res.token, res.email);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? t('auth.invalidCredentials'))
          : t('auth.connectionError');
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden px-4"
      style={{ background: '#F4F6FB' }}
    >
      {/* Latitude/longitude graticule — faint navy */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.05] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="graticule" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" fill="none" stroke="#002060" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#graticule)" />
      </svg>
      {/* Soft navy bloom from the top */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: '900px', height: '520px',
          background: 'radial-gradient(ellipse at center, rgba(0,32,96,0.10) 0%, transparent 70%)',
          top: '-160px', left: '50%', transform: 'translateX(-50%)',
        }}
      />

      {/* Card */}
      <div
        className="relative w-full max-w-[420px] rounded-3xl overflow-hidden"
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(0,32,96,0.12)',
          boxShadow: '0 30px 70px -24px rgba(15,27,51,0.30)',
        }}
      >
        {/* Header — brand mark + editorial title */}
        <div className="px-8 pt-9 pb-7 text-center">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-5"
            style={{ background: '#002060' }}
          >
            <span className="text-2xl">🗺️</span>
          </div>
          <h1 className="font-display text-[26px] leading-none tracking-tightest" style={{ color: '#002060' }}>
            GeoTenant
          </h1>
          <p className="text-ink-300 text-sm mt-2">Cartographie · plateforme multi-tenant</p>
        </div>

        <div className="px-8 pb-8 space-y-7">
          {/* Section A — Admin login */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px" style={{ background: 'rgba(0,32,96,0.12)' }} />
              <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-[0.14em] whitespace-nowrap">
                {t('auth.adminSection')}
              </span>
              <div className="flex-1 h-px" style={{ background: 'rgba(0,32,96,0.12)' }} />
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-ink-300 mb-1.5 block">{t('auth.email')}</label>
                <input
                  type="email"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm text-ink-50 placeholder-ink-700 focus:outline-none transition-all"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid rgba(0,32,96,0.16)',
                  }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(0,32,96,0.55)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(0,32,96,0.10)'; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(0,32,96,0.16)'; e.currentTarget.style.boxShadow = 'none'; }}
                  placeholder="admin@geotenant.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-300 mb-1.5 block">{t('auth.password')}</label>
                <input
                  type="password"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm text-ink-50 placeholder-ink-700 focus:outline-none transition-all"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid rgba(0,32,96,0.16)',
                  }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(0,32,96,0.55)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(0,32,96,0.10)'; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(0,32,96,0.16)'; e.currentTarget.style.boxShadow = 'none'; }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>

              {error && (
                <div
                  className="rounded-xl px-3 py-2 text-xs"
                  style={{ background: 'rgba(181,83,59,0.12)', border: '1px solid rgba(181,83,59,0.30)', color: '#D98A72' }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-2.5"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {t('auth.loggingIn')}
                  </>
                ) : (
                  t('auth.loginButton')
                )}
              </button>
            </form>
          </div>

          {/* Section B — Tenant Keycloak */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px" style={{ background: 'rgba(0,32,96,0.12)' }} />
              <span className="text-[11px] font-semibold text-ink-500 uppercase tracking-[0.14em] whitespace-nowrap">
                {t('auth.tenantSection')}
              </span>
              <div className="flex-1 h-px" style={{ background: 'rgba(0,32,96,0.12)' }} />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => void keycloakRedirect('tenant-a')}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-2"
                style={{ background: '#FFFFFF', color: '#002060', border: '1px solid rgba(0,32,96,0.30)' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#002060'; e.currentTarget.style.color = '#FFFFFF'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.color = '#002060'; }}
              >
                Tenant A
              </button>
              <button
                onClick={() => keycloakRedirect('tenant-b')}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-2"
                style={{ background: '#FFFFFF', color: '#002060', border: '1px solid rgba(0,32,96,0.30)' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#002060'; e.currentTarget.style.color = '#FFFFFF'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.color = '#002060'; }}
              >
                Tenant B
              </button>
            </div>

            <p className="text-xs text-ink-500 text-center">
              {t('auth.keycloakSSO')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
