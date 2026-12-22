import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';
import * as purchase from '../../src/dashboard/lib/purchase.ts';
import { trustedOAuthReturnTo } from '../../src/dashboard/lib/desktop-login.ts';
import { findPlanOffer } from '../../src/dashboard/lib/plan-catalog.ts';
import * as paths from '../../src/dashboard/lib/paths.ts';

const require = createRequire(import.meta.url);
const source = await readFile(new URL('../../app/(dashboard)/dashboard/login/page.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const priority = { code: 'pro', display_name: 'Pro · High priority', priority_plan: true };
const plan = { code: 'pro', display_name: 'Pro', priority_option: priority };
function loadPage(user = null) {
  const dependencies = {
    '@/shared/app-analytics': { AppAnalytics: 'AppAnalytics' },
    '@/dashboard/components/link': { default: 'Link' },
    '@/dashboard/lib/redirect': { redirect(destination) { throw new Error(`redirect:${destination}`); } },
    '@/dashboard/components/icons': Object.fromEntries(['ArrowLeftIcon', 'AnalyticsIcon', 'CheckIcon', 'KeyIcon', 'SparklesIcon'].map(name => [name, name])),
    '@/dashboard/lib/server-user': { getCurrentIdentity: async () => user },
    '@/dashboard/lib/purchase': purchase,
    '@/dashboard/lib/desktop-login': { trustedOAuthReturnTo },
    '@/dashboard/lib/paths': paths,
    './login-form': { LoginForm: 'LoginForm' },
    '@/dashboard/lib/server-plan-catalog': { getPublicPlanCatalog: async () => ({ plans: [plan] }) },
    '@/dashboard/lib/plan-catalog': { findPlanOffer },
  };
  const loaded = { exports: {} };
  new Function('module', 'exports', 'require', compiled)(loaded, loaded.exports, name => dependencies[name] ?? require(name));
  return loaded.exports.default;
}
function find(node, predicate) {
  if (Array.isArray(node)) return node.map(child => find(child, predicate)).find(Boolean);
  if (!node?.props) return undefined;
  return predicate(node) ? node : find(node.props.children, predicate);
}
const origin = process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_DASHBOARD_URL || 'https://gathos.com';
function assertOAuthReturnTo(tree, destination) {
  for (const path of ['/api/auth/google', '/api/auth/github', '/api/auth/login']) {
    const link = find(tree, node => node.type === 'Link' && node.props.href.startsWith(path));
    assert.ok(link);
    assert.equal(new URL(link.props.href, origin).searchParams.get('return_to'), destination ? paths.dashboardUrl(destination, origin) : null);
  }
}

test('priority checkout survives password login, signup, and all OAuth providers', async () => {
  const tree = await loadPage()({ searchParams: Promise.resolve({ plan: 'pro', priority: '1', signup: '1' }) });
  const form = find(tree, node => node.type === 'LoginForm');
  assert.equal(form.props.destination, '/checkout?plan=pro&priority=1');
  assert.equal(form.props.startWithSignup, true);
  assertOAuthReturnTo(tree, '/checkout?plan=pro&priority=1');
});

test('desktop resume still wins over purchase parameters and rejects arbitrary return URLs', async () => {
  const tree = await loadPage()({ searchParams: Promise.resolve({ returnTo: '/desktop-login?resume=1', plan: 'pro', priority: '1' }) });
  assert.equal(find(tree, node => node.type === 'LoginForm').props.destination, '/desktop-login?resume=1');
  assertOAuthReturnTo(tree, '/desktop-login?resume=1');
  const untrusted = await loadPage()({ searchParams: Promise.resolve({ returnTo: 'https://untrusted.test' }) });
  assert.equal(find(untrusted, node => node.type === 'LoginForm').props.destination, '/');
  assertOAuthReturnTo(untrusted, null);
});

test('a confirmed checkout return takes precedence over a newly selected priority plan', async () => {
  const checkout = '00000000-0000-4000-8000-000000000001';
  const tree = await loadPage()({ searchParams: Promise.resolve({ plan: 'pro', priority: '1', checkout }) });
  const destination = `/checkout/success?checkout=${checkout}`;
  assert.equal(find(tree, node => node.type === 'LoginForm').props.destination, destination);
  assertOAuthReturnTo(tree, destination);
});

test('already signed-in users retain priority and desktop return destinations', async () => {
  const page = loadPage({ userId: 'test-user' });
  await assert.rejects(page({ searchParams: Promise.resolve({ plan: 'pro', priority: '1' }) }), /redirect:\/checkout\?plan=pro&priority=1/);
  await assert.rejects(page({ searchParams: Promise.resolve({ returnTo: '/desktop-login?resume=1' }) }), /redirect:\/desktop-login\?resume=1/);
});

test('offer redemption survives password signup and all OAuth providers', async () => {
  const destination = '/redeem/12345678-1234-4234-8234-123456789abc.' + 'a'.repeat(64);
  const tree = await loadPage()({ searchParams: Promise.resolve({ returnTo: destination, signup: '1' }) });
  assert.equal(find(tree, node => node.type === 'LoginForm').props.destination, destination);
  assert.equal(find(tree, node => node.type === 'LoginForm').props.redeemingOffer, true);
  assertOAuthReturnTo(tree, destination);
  await assert.rejects(loadPage({ userId: 'existing' })({ searchParams: Promise.resolve({ returnTo: destination }) }), new RegExp('redirect:' + destination));
  assert.equal(purchase.safeLoginDestination('//evil.test/redeem/token', null, null), '/');
  assert.equal(purchase.safeLoginDestination(destination + '?redirect=https://evil.test', null, null), '/');
});

test('cancelled checkout survives login without becoming a fresh payment attempt', async () => {
  const values={plan:'pro',priority:'1',cancelled:'1'};
  const destination='/checkout?plan=pro&priority=1&cancelled=1';
  const tree=await loadPage()({searchParams:Promise.resolve(values)});
  assert.equal(find(tree,node=>node.type==='LoginForm').props.destination,destination);
  assertOAuthReturnTo(tree,destination);
  await assert.rejects(loadPage({userId:'existing'})({searchParams:Promise.resolve(values)}),error=>error.message===`redirect:${destination}`);
});

test('Creator banner coupon survives sign-in only for the standard Creator offer', async () => {
  for (const [params, path] of [
    [{plan: 'creator'}, '/checkout?plan=creator&coupon=GATHOS50'],
    [{plan: 'creator', priority: '1'}, '/checkout?plan=creator&priority=1'],
    [{plan: 'pro'}, '/checkout?plan=pro'],
  ]) {
    const tree = await loadPage()({searchParams: Promise.resolve({...params, coupon: 'GATHOS50'})});
    assert.equal(find(tree, node => node.type === 'LoginForm').props.destination, path);
    assertOAuthReturnTo(tree, path);
  }
});

test('MCP consent returns survive email login, signup and all social sign-in links', async () => {
  const destination = '/mcp/connect?request=' + 'a'.repeat(43);
  const tree = await loadPage()({ searchParams: Promise.resolve({ returnTo: destination, signup: '1' }) });
  assert.equal(find(tree, node => node.type === 'LoginForm').props.destination, destination);
  assertOAuthReturnTo(tree, destination);
  await assert.rejects(loadPage({ userId: 'existing' })({ searchParams: Promise.resolve({ returnTo: destination }) }), error => error.message === `redirect:${destination}`);
});
