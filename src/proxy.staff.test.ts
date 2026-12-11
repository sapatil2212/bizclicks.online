import { SignJWT } from 'jose';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { proxy } from './proxy';

// Signature only (no database), as in proxy.doctor.test.ts.
const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'chatnexgen_jwt_access_secret_2026_key_v1');

async function visit(path: string, method = 'GET') {
  const token = await new SignJWT({ userId: 'u-1', email: 'x@clinic.com', role: 'clinic_staff' }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('5m').sign(secret);
  return proxy(new NextRequest(new URL(path, 'http://localhost:3002'), { method, headers: { cookie: `accessToken=${token}` } }));
}

describe('proxy — clinic staff logins', () => {
  it('sends staff from admin and clinical pages to their dashboard', async () => {
    for (const path of ['/healthcare/staff', '/healthcare/setup', '/healthcare/consultations', '/contacts', '/campaigns', '/connections', '/subscription']) {
      const res = await visit(path);
      expect(res.status, path).toBe(307);
      expect(new URL(res.headers.get('location')!).pathname).toBe('/dashboard');
    }
  });

  it('lets staff open pages a feature can give them', async () => {
    for (const path of ['/dashboard', '/settings', '/inbox', '/healthcare/appointments', '/healthcare/live-queue', '/healthcare/patients']) {
      expect((await visit(path)).headers.get('location'), path).toBeNull();
    }
  });

  it('refuses admin APIs, including older routes that read the JWT themselves', async () => {
    for (const [method, path] of [['POST', '/api/supabase-compat'], ['POST', '/api/auth/update-user'], ['POST', '/api/whatsapp/send'], ['GET', '/api/whatsapp/config'], ['GET', '/api/healthcare/setup'], ['POST', '/api/healthcare/staff']] as const) {
      const res = await visit(path, method);
      expect(res.status, path).toBe(403);
      expect((await res.json()).success).toBe(false);
    }
  });
});
