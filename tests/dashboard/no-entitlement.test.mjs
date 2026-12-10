import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import * as purchase from '../../src/dashboard/lib/purchase.ts';

const require = createRequire(import.meta.url);
async function load(path, dependencies = {}) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  new Function('module', 'exports', 'require', compiled)(loaded, loaded.exports,
    name => dependencies[name] ?? require(name));
  return loaded.exports;
}
const { SubscriptionDetails } = await load('../../src/dashboard/components/subscription-details.tsx');

for (const access_active of [false, undefined]) {
  test(`null entitlement renders no access with access_active=${access_active}`, async () => {
    const user = { userId: 'user', email: 'user@example.test', name: 'User', plan: 'free',
      subscription: null, plan_details: null, trial: null, product_codes: [], access_active };
    const { SubscriptionClient } = await load('../../src/dashboard/components/subscription-client.tsx', {
      react: { useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}], useEffect() {} },
      '@/dashboard/components/link': { default: 'a' },
      '@/dashboard/components/icons': Object.fromEntries(['CardIcon', 'CheckIcon', 'SparklesIcon', 'VoiceIcon', 'WarningIcon'].map(name => [name, 'i'])),
      '@/dashboard/components/page-header': { PageHeader: () => null },
      '@/dashboard/components/subscription-details': { SubscriptionDetails },
      '@/dashboard/lib/purchase': purchase,
      '@/dashboard/lib/client-api': { dashboardRequest() { assert.fail('render must not make requests'); } },
      './dashboard-account': { useDashboardAccount: () => ({ user, update() {}, refresh() {} }) },
    });
    const html = renderToStaticMarkup(SubscriptionClient({ initialUser: user, paymentTarget: null }));
    assert.match(html, /No active plan/);
    assert.match(html, /No active subscription/);
    assert.match(html, /Access unavailable/);
    assert.doesNotMatch(html, /Access is ready|Plan unavailable/);
  });
}

test('Creator offer summary distinguishes the first paid month, renewal and trial', async () => {
  const summaryAnalytics = await load('../../src/shared/use-plan-summary-analytics.ts', {
    './analytics': {
      preference: () => 'disabled', captureTrackingConsent: () => null,
      subscribePreference() { assert.fail('SSR must not subscribe to browser analytics'); },
      syncIdentity() { assert.fail('SSR must not identify browser users'); },
      track() { assert.fail('SSR must not emit browser events'); },
    },
    './plan-summary-session': await import('../../src/shared/plan-summary-session.ts'),
  });
  const { PlanDetails } = await load('../../app/(dashboard)/dashboard/plans/[plan]/plan-details.tsx', {
    '@/dashboard/components/link': { default: 'a' },
    '@/dashboard/lib/purchase': purchase,
    '@/dashboard/lib/plan-catalog': await import('../../src/dashboard/lib/plan-catalog.ts'),
    '@/shared/use-plan-summary-analytics': summaryAnalytics,
  });
  const { createElement } = await import('react');
  const plan = { code: 'creator', display_name: 'Creator', price_minor: 4900, currency: 'USD',
    billing_interval: 'month', products: [], fixed_window_limit: null, concurrency_limit: null };
  const render = props => renderToStaticMarkup(createElement(PlanDetails, {
    plan, selectedPriority: false, windowSeconds: 14400, trialDays: 7, trialEligible: false, siteUrl: '/', ...props,
  }));
  const sale = render({ coupon: 'GATHOS50' });
  assert.match(sale, /\$24\.50/);
  assert.match(sale, /Renews at \$49\/month after the first paid month/);
  assert.match(sale, /coupon=GATHOS50/);
  assert.doesNotMatch(sale, /7 days free/);
  assert.match(render({ coupon: 'GATHOS50', trialEligible: true }), /7 days free/);
  assert.doesNotMatch(render({}), /\$24\.50|coupon=GATHOS50/);
});
