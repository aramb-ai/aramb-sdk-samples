import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ signOut: vi.fn() }));
vi.mock('@/lib/viewer', () => ({ requireViewer: async () => ({ email: 'ada@acme.test', subTenant: 'u_ada' }) }));

const { default: Home } = await import('../app/page');

afterEach(() => vi.unstubAllEnvs());

describe('home page', () => {
  it('links an admin to /admin', async () => {
    vi.stubEnv('ADMIN_EMAILS', 'ada@acme.test');
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('href="/admin"');
    expect(html).not.toContain('company admins only');
  });

  it('links anyone else to /admin too, and says it is for admins', async () => {
    vi.stubEnv('ADMIN_EMAILS', '');
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('href="/admin"');
    expect(html).toContain('company admins only');
  });
});
