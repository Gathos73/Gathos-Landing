import test from 'node:test';
import assert from 'node:assert/strict';
import { safeMCPReturnTo, validMCPRedirect } from '../../src/dashboard/lib/mcp-login.ts';
import { safeLoginDestination } from '../../src/dashboard/lib/purchase.ts';
import { trustedOAuthReturnTo } from '../../src/dashboard/lib/desktop-login.ts';
const request = 'a'.repeat(43), destination = `/mcp/connect?request=${request}`;

test('MCP consent resumes through email and social sign-in with a strict local return path', () => {
  assert.equal(safeMCPReturnTo(destination), destination);
  assert.equal(safeLoginDestination(destination, null, null), destination);
  assert.equal(trustedOAuthReturnTo(destination, 'https://gathos.com/dashboard'), `https://gathos.com/dashboard${destination}`);
  for (const bad of [`${destination}&next=https://evil.test`, '//evil.test', '/mcp/connect', ['/mcp/connect'], `/mcp/connect?request=${request}&request=${request}`, `/mcp/connect?request=${'x'.repeat(44)}`]) {
    assert.equal(safeMCPReturnTo(bad), null);
    assert.equal(safeLoginDestination(bad, null, null), '/');
  }
});

test('consent return navigation stays on the registered callback origin and path', () => {
  const registered = 'https://claude.ai/api/mcp/auth_callback';
  assert.ok(validMCPRedirect(`${registered}?code=opaque&state=state&iss=https://api.gathos.com`, registered));
  assert.ok(validMCPRedirect(`${registered}?error=access_denied`, registered));
  assert.ok(validMCPRedirect('http://127.0.0.1:3000/callback?code=opaque', 'http://127.0.0.1:3000/callback'));
  for (const bad of ['https://evil.test/?code=opaque', 'https://claude.ai/elsewhere?code=opaque', `${registered}?code=opaque#fragment`, `${registered}?not_a_code=x`, 'javascript:alert(1)']) assert.equal(validMCPRedirect(bad, registered), false);
});
