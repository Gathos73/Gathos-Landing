# Gathos MCP server

Connect an AI agent to Gathos image, speech and video generation through the Model Context Protocol (MCP). The server exposes six tools over **Streamable HTTP**, using OAuth connections, with the same generation queue, entitlement checks and allowance as the REST API.

**Endpoint:** `https://api.gathos.com/mcp` · **Authentication:** OAuth sign-in.

## Before you connect

Create or sign in to your [Gathos account](/dashboard). Your account needs active product access and available allowance. OAuth lets you approve several products in one connection. MCP accepts OAuth access tokens only. API keys remain available for the REST API.

## Connect ChatGPT or Claude with OAuth

1. In your client's custom app or connector settings, add the remote MCP URL `https://api.gathos.com/mcp`.
2. Choose **OAuth** when prompted. The client discovers and registers with Gathos automatically; you do not need to create an API key, OAuth client ID, or client secret.
3. Sign in to Gathos using your normal email, Google, GitHub or organization sign-in. If you are already signed in, review the consent screen directly.
4. Verify the app and return destination, select the products it may use, then choose **Authorize selected products**. Canceling returns an access-denied response without granting access.
5. Back in your client, ask it to call `list_products` before generating anything.

Custom app/connector availability and names depend on your client account and workspace policy. This is a custom remote connection; implementing OAuth does not automatically publish Gathos in either provider's directory. Your workspace administrator may need to enable or add the connector. See [ChatGPT authentication](https://developers.openai.com/plugins/build/auth) and [Claude connector authentication](https://claude.com/docs/connectors/building/authentication) for the client requirements.

The consent screen shows a client-provided app name and the actual redirect hostname. Check the destination before approving; the name alone does not verify who operates an app. Local coding agents can use an HTTP loopback callback, which is identified on the consent screen.

### Connection permissions and lifetime

A connection may discover the selected products, submit/retry generations, read their history and download their outputs. It cannot manage billing, subscriptions or API keys. New products or upgrades do not silently expand an existing grant. Reduced or suspended account access takes effect on subsequent requests.

Access tokens last up to **one hour**. Your client refreshes them automatically; refresh tokens rotate after each use. A connection expires after **30 days**, when you must reconnect. Requests to approve access expire after ten minutes, and authorization codes expire after two minutes. Signing out of all Gathos sessions or another account session-version reset invalidates the connection.

Open [Connected apps](/dashboard/connections) to review granted products and revoke a connection. Revocation prevents further access and refresh. Existing REST API keys are managed independently in [API keys](/dashboard/api-keys); revoking an OAuth connection does not revoke those keys.

### OAuth endpoints

| Purpose | Endpoint |
| --- | --- |
| Protected resource metadata | `GET /.well-known/oauth-protected-resource/mcp` (also available at the origin's root well-known path) |
| Authorization server metadata | `GET /.well-known/oauth-authorization-server` |
| Dynamic client registration (DCR) | `POST /register` |
| Authorization and consent | `GET /authorize` followed by the Gathos consent screen |
| Code exchange and refresh | `POST /token` |
| Token revocation | `POST /revoke` |

Gathos supports the authorization-code flow with **S256 PKCE**, the `gathos:mcp` scope, resource/audience binding to `https://api.gathos.com/mcp`, and public (`none`) or confidential (`client_secret_post`, `client_secret_basic`) clients. Token and revocation requests use form encoding. DCR is supported; Client ID Metadata Documents and `client_credentials` grants are not advertised. Clients should select DCR rather than CIMD for this server. Redirects must match registered URIs and carry the authorization-server issuer identifier. OAuth tokens are valid only at the MCP endpoint, not as REST API keys.

## Coding-agent quickstart

Use a client that supports remote Streamable HTTP and OAuth. In Claude Code, add Gathos:

```bash
claude mcp add --transport http gathos https://api.gathos.com/mcp
```

Complete the OAuth sign-in when prompted and approve the products your agent may use. For other clients, add the same server URL and select OAuth. No API-key header is needed or accepted.

For clients using an `mcpServers` JSON configuration with automatic OAuth discovery:

```json
{
  "mcpServers": {
    "gathos": {
      "url": "https://api.gathos.com/mcp"
    }
  }
}
```

Ask your agent to call `list_products` before submitting work. Product permissions come from your OAuth consent and current account access. Supplying an API key in a header or tool argument cannot expand those permissions. Dashboard cookies alone do not authenticate MCP tool calls.

## Tools

All tools require authentication, including discovery. Tool arguments cannot select a user or override the OAuth connection.

| Tool | Arguments | Result and behavior |
| --- | --- | --- |
| `list_products` | None | Products approved for this connection, with `code`, `name`, `contract_version` and `input_schema`. |
| `create_generation` | `product_code`, `input_payload`, `identity_key`; optional `title` | Queues work and returns `generation_id`, `attempt_id`, `status`, `replayed` and `poll_after_seconds`. Uses your plan allowance. |
| `get_generation` | `generation_id` (UUID), optional `wait_seconds` (0–20; default 20) | Owned generation details, status, attempts and output asset IDs. Requires an authorized product scope. |
| `list_generations` | Optional `limit` (1–100, default 20), `offset` (0+, default 0) | Paginated user history for the connection's approved products, with `generations`, `total`, `limit` and `offset`. Includes jobs created through other interfaces. |
| `get_asset_url` | `asset_id` (UUID) | Temporary URL for an owned output or thumbnail associated with an approved product, plus `expires_in_seconds` (3600). |
| `retry_generation` | `generation_id` (UUID) | Appends a policy-checked retry attempt to an eligible failed generation and returns generation and attempt IDs. |

`title` is limited to 500 characters. `identity_key` must be nonblank and at most 255 characters. Product-specific inputs are validated against the current catalog schema. Discover the schema instead of guessing fields or assuming every account has the same products.

Read tools carry MCP read-only annotations. Generation submission and retry are marked as operations with side effects. Agents should obtain your approval before spending your allowance; tool annotations are guidance for the client, not a billing confirmation mechanism.

## Generate an image

With image generation approved for your OAuth connection, call `list_products`, then submit:

```json
{
  "name": "create_generation",
  "arguments": {
    "product_code": "image",
    "input_payload": {
      "prompt": "A quiet mountain cabin at sunrise"
    },
    "identity_key": "cabin-cover-001",
    "title": "Cabin cover"
  }
}
```

The result is immediately available as structured MCP content. A typical queued result is:

```json
{
  "generation_id": "a4e2b3cb-99a5-4d16-b874-7a183fd4b130",
  "attempt_id": "b7f53429-5600-4370-a9c8-090dcf45f734",
  "status": "queued",
  "replayed": false,
  "poll_after_seconds": 3
}
```

These IDs are illustrative. Use the actual IDs returned by your request.

## Poll and download

Call `get_generation` with `{"generation_id":"YOUR_RETURNED_UUID"}`. By default, each call waits up to 20 seconds for a fresh completion or output status, reducing client round trips. Set `wait_seconds` to `0` for an immediate snapshot. A status wait timing out simply returns the current state; it does not cancel the generation.

Follow the response fields:

- `outputs_ready: true` and `next_action: "get_asset_url"`: stop checking completion. Call `get_asset_url` with `primary_asset_id` or an output's `asset_id`.
- `terminal: true` and `next_action: "report_failure"`: stop polling and report the terminal state (`failed`, `cancelled`, or `expired`).
- `next_action: "get_generation"`: work is still pending. Respect `poll_after_seconds` before the next bounded status call.
- `next_action: "wait_for_outputs"`: generation succeeded and output archival is still pending. Wait for the output instead of treating it as failed.

Make at most four status calls per chat turn. If work remains pending, return `generation_id` and `dashboard_url` so the user can open the result or resume checking in a later turn. Client or agent timeouts do not mean the job failed; never submit a duplicate generation to recover a timed-out status check.

The tool returns a Gathos download link that remains valid when a chat client adds tracking parameters. Gathos checks the connection and asset access again before redirecting to storage. Revoking the OAuth connection also invalidates its download links.

Download URLs are temporary bearer capabilities: anyone with a valid link may be able to access that output. Keep them private and request a fresh URL if one expires. Asset IDs from another user or product are unavailable to this connection. Downloading does not require your Gathos key to be forwarded to the signed URL.

## Idempotency and retries

Choose a unique `identity_key` for each intended generation. If submission times out, resend **the same key, product and payload**. A replay returns the original generation with `replayed: true`. Reusing a key with different input is rejected. A fresh key creates new work and may consume another allowance slot.

Identity keys are scoped to the account and the MCP submission namespace. They are not MCP request IDs and are not shared with the REST submission namespace. Reuse the original interface when recovering an uncertain submission.

`retry_generation` is different: it asks the backend to retry an eligible failed generation using the existing generation and billing policy. Active, successful or non-retryable jobs are rejected. Repeating a retry while its new attempt is active does not create another simultaneous attempt. Neither submission retries nor generation retries bypass quota, entitlement or concurrency checks.

## Errors and limits

Transport and authentication errors use HTTP status codes. Domain failures from tool execution normally return HTTP 200 with MCP `isError: true`; inspect the tool result before assuming success.

| Error | Action |
| --- | --- |
| HTTP 401 | Reconnect with OAuth. OAuth clients can refresh an expired access token; a revoked, replayed or expired grant requires sign-in again. Cookies alone do not authenticate MCP. |
| HTTP 401 with API-key or mixed headers | Use only the OAuth access token in `Authorization: Bearer <access_token>`. MCP rejects API keys and the `X-API-Key` header. |
| HTTP 403 | Check account access and, for browser requests, the allowed Origin. |
| HTTP 421 | The request Host is not allowed by the deployment. Use the configured API hostname. |
| HTTP 413 | The request exceeds the MCP body limit (4 MiB). Use supported URL or asset inputs for large media. |
| HTTP 429 | Ingress rate limit reached. Respect `Retry-After`. The default is 180 MCP requests per minute per bearer credential. OAuth endpoints also have a 30-request-per-minute IP limit. |
| `product_not_authorized` | Reconnect with OAuth and approve the requested product, if your plan includes it. |
| `generation_not_found` / `asset_not_found` | Check the ID, owning account and approved products. The server does not disclose whether another user's object exists. |
| Input validation error | Inspect `list_products` and correct the product payload or tool arguments. |
| Quota or concurrency error | Wait for the reported retry interval or check your account allowance. |
| `generation_not_retryable` | Inspect the generation state; retry is permitted only for eligible failures. |
| `request_failed` | Save the generation ID, retry reads later, and contact support if the problem persists. Recover uncertain submissions with the original identity key. |

The server is stateless at the MCP transport level and returns JSON responses. Clients should still perform the standard MCP initialization and notification handshake. Send `Content-Type: application/json` and an `Accept` header supporting `application/json, text/event-stream`; include the negotiated MCP protocol version on subsequent requests. No sticky sessions or persistent MCP session ID are required. Tool discovery is stable; product contracts are discovered through `list_products`.

## Local development and protocol inspection

Run the backend and main site using their normal local setup. Set `MCP_OAUTH_ISSUER=http://localhost:8000`, `SITE_URL=http://localhost:5173` and `DASHBOARD_URL=http://localhost:5173/dashboard`, then connect to `http://localhost:8000/mcp` using OAuth and a local Gathos account. Generation execution requires the usual provider configuration and workers; the MCP server itself does not run model inference.

Launch the official MCP Inspector in a separate terminal:

```bash
npx @modelcontextprotocol/inspector
```

Select Streamable HTTP, enter the local endpoint and complete its OAuth sign-in flow. Check initialization, `tools/list`, `list_products`, submission, polling and download. Configure only a trusted local Inspector Origin in `MCP_ALLOWED_ORIGINS` when needed; do not allow arbitrary origins. The automated tests use isolated test accounts and storage/provider mocks and do not spend production allowance.

## Security and deployment

Apply the backend OAuth migration before starting this release. Serve the endpoint and its discovery, registration, authorization, token and revocation routes over HTTPS behind the same trusted reverse proxy as the API. Forward `Authorization`, `Accept`, `Content-Type` and MCP protocol headers. Preserve JSON-RPC responses and HTTP status codes; do not route `/mcp` to an HTML application or cache authenticated responses.

`MCP_ALLOWED_HOSTS` and `MCP_ALLOWED_ORIGINS` are JSON-array environment settings. The defaults allow the Gathos API hosts and local development hosts; browser origins include the Gathos site, dashboard and local development. Restrict local entries for a public deployment if unnecessary. Browser CORS must also permit the intended origin through the backend's existing site configuration. Origin validation is a browser security measure; non-browser agents can omit Origin and still require authentication.

OAuth grants are validated on every HTTP request. Tokens are stored as hashes. Revoking a connection prevents further access through its tokens. Histories and outputs are checked for both user ownership and product scope. Credentials and provider configuration are never accepted through tool arguments. No admin, billing mutation, key management or arbitrary HTTP tools are exposed.

See the [REST documentation](/docs) for product request details and the [interactive homepage walkthrough](/#mcp) for a credential-free simulation.
