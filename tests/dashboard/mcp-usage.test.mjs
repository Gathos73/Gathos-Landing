import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const source = await readFile(new URL('../../src/dashboard/components/analytics-dashboard.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const loaded = { exports: {} };
const dependencies = {
  '@/dashboard/components/link': { default: 'a' },
  '@/dashboard/components/icons': Object.fromEntries(['AnalyticsIcon', 'KeyIcon', 'RefreshIcon', 'SparklesIcon'].map(name => [name, 'i'])),
  '@/dashboard/components/usage-chart': {
    UsageChart: () => null, UsageWindow: ({ start, end }) => React.createElement('span', null, `${start} – ${end}`), SERVICE_COLORS: {},
    serviceColor: () => '#000', serviceLabel: () => 'Image generation', formatTimestamp: value => value,
  },
  '@/dashboard/components/page-header': { PageHeader: () => null },
  '@/dashboard/lib/client-api': { dashboardRequest() { assert.fail('SSR must not fetch'); } },
  '@/dashboard/lib/demo-data': { createDemoUsage() { assert.fail('Real usage must not use demo data'); } },
};
new Function('module', 'exports', 'require', compiled)(loaded, loaded.exports, name => dependencies[name] ?? require(name));

test('dashboard shows OAuth MCP activity and links to its generation without inventing an API key', () => {
  const id = 'df3be88d-ac87-4d51-99bb-255fe750789a';
  const timestamp = '2026-12-16T14:48:28Z';
  const initialUsage = {
    summary: { requests: 2, active_keys: 1, total_keys: 1, lifetime_calls: 1, lifetime_generations: 1 },
    by_type: { image: 2 }, keys: [], daily: [{ date: timestamp, image: 2, total: 2 }],
    period: { days: 1, start: '2026-12-16T00:00:00Z', end: '2026-12-17T00:00:00Z', timezone: 'UTC' },
    recent: [
      { generation_id: id, source: 'mcp', type: 'image', created_at: timestamp, api_key: null },
      { type: 'image', created_at: timestamp, api_key: { id: 'key', name: 'REST production', type: 'image' } },
    ], truncated: false,
  };
  const html = renderToStaticMarkup(React.createElement(loaded.exports.AnalyticsDashboard, { demo: false, initialUsage }));
  assert.match(html, /MCP connection/);
  assert.match(html, new RegExp(`href="/generations/${id}"`));
  assert.match(html, /REST production/);
  assert.doesNotMatch(html, /Dashboard session/);
});

function renderUsage({ requests = 1, start = '2026-12-15T21:31:00Z', end = '2026-12-16T21:31:00Z', sampledAt = end, limits } = {}) {
  const initialUsage = {
    summary: { requests, active_keys: 3 }, by_type: { image: requests }, keys: [], daily: [], recent: [],
    period: { days: 1, start, end, sampled_at: sampledAt }, limits,
  };
  return renderToStaticMarkup(React.createElement(loaded.exports.AnalyticsDashboard, { demo: false, initialUsage }));
}

test('a single OAuth request in 24 hours has a fractional hourly average instead of zero', () => {
  const html = renderUsage();
  assert.match(html, /Hourly average<\/p><strong>0\.042<\/strong>/);
  assert.match(html, /Total requests<\/p><strong>1<\/strong>/);
  assert.match(html, /Active keys<\/p><strong>3<\/strong>/);
  assert.match(html, /MCP uses OAuth and contributes to total requests without using an API key/);
  assert.match(renderUsage({ requests: 0 }), /Hourly average<\/p><strong>0<\/strong>/);
  assert.match(renderUsage({ start: '2026-12-09T21:31:00Z' }), /Hourly average<\/p><strong>0\.006<\/strong>/);
});

test('current-window rate uses elapsed time and quota counters retain their own window', () => {
  const html = renderUsage({
    start: '2026-12-16T20:00:00Z', end: '2026-12-17T00:00:00Z', sampledAt: '2026-12-16T20:30:00Z',
    limits: { access_active: true, window_starts_at: '2026-12-16T20:00:00Z', window_ends_at: '2026-12-17T00:00:00Z',
      items: [{ id: 'image', label: 'Image generation', kind: 'requests', limit: 500, used: 0, remaining: 500, reserved: 0, resets_at: '2026-12-17T00:00:00Z', window_seconds: 14400 }] },
  });
  assert.match(html, /Hourly average<\/p><strong>2<\/strong>/);
  assert.match(html, /Current quota window/);
  assert.match(html, /2026-12-16T20:00:00Z – 2026-12-17T00:00:00Z/);
  assert.match(html, /aria-label="0 of 500 requests used">0\/500/);
});
