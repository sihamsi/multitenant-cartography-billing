import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Spinner } from '../components/ui/Spinner';

function decodeJwtPayload(token: string): Record<string, unknown> {
  try {
    const payload = token.split('.')[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function OAuthCallback() {
  const { loginAsTenant } = useAuthStore();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function handleCallback() {
      // Authorization code is returned in the fragment (#code=...&state=...)
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const code  = params.get('code');
      const state = params.get('state'); // realm ('tenant-a' | 'tenant-b')

      if (!code) {
        window.location.replace('/');
        return;
      }

      const realm    = state || sessionStorage.getItem('pkce_realm') || '';
      const verifier = sessionStorage.getItem('pkce_verifier') || '';

      sessionStorage.removeItem('pkce_verifier');
      sessionStorage.removeItem('pkce_realm');

      // Exchange authorization code for access token (PKCE — no client secret needed)
      let accessToken: string;
      try {
        const tokenEndpoint =
          `http://localhost:8686/realms/${realm}/protocol/openid-connect/token`;

        const body = new URLSearchParams({
          grant_type:    'authorization_code',
          code,
          redirect_uri:  `${window.location.origin}/callback`,
          client_id:     'geotenant-frontend-local',
          code_verifier: verifier,
        });

        const res = await fetch(tokenEndpoint, {
          method:  'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });

        if (!res.ok) {
          const err = await res.text();
          throw new Error(`Token exchange failed (${res.status}): ${err}`);
        }

        const data = (await res.json()) as { access_token?: string };
        if (!data.access_token) throw new Error('No access_token in response');
        accessToken = data.access_token;
      } catch (e) {
        setErrorMsg((e as Error).message);
        return;
      }

      // Decode claims — use realm as tenantId (maps to DB in backend)
      const claims = decodeJwtPayload(accessToken);
      const iss    = (claims['iss'] as string | undefined) ?? '';
      const realmFromToken = iss.match(/\/realms\/([^/]+)$/)?.[1] ?? realm;

      loginAsTenant(accessToken, realmFromToken, realmFromToken.toUpperCase());
      window.location.replace('/');
    }

    void handleCallback();
  }, [loginAsTenant]);

  if (errorMsg) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-4 p-6"
        style={{ background: '#F4F6FB' }}
      >
        <p className="text-sm font-semibold text-accent-red">Erreur d'authentification</p>
        <p className="text-xs text-slate-500 max-w-md text-center break-all">{errorMsg}</p>
        <button
          className="text-xs text-tms-blue underline mt-2"
          onClick={() => window.location.replace('/')}
        >
          Retour à la connexion
        </button>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-4"
      style={{ background: '#F4F6FB' }}
    >
      <Spinner size={32} />
      <p className="text-sm text-slate-400">Authentification en cours…</p>
    </div>
  );
}
