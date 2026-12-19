import { useState } from 'react'

const steps = [
  { name: 'Discover', prompt: 'What can I create with my connected Gathos account?', tool: 'list_products', input: {}, output: { products: [{ code: 'image', name: 'Image generation', input_schema: { required: ['prompt'] } }] }, note: 'Your agent discovers the product and input contract allowed by your OAuth connection.' },
  { name: 'Create', prompt: 'Use Gathos to generate an image of a quiet mountain cabin at sunrise.', tool: 'create_generation', input: { product_code: 'image', input_payload: { prompt: 'A quiet mountain cabin at sunrise' }, identity_key: 'cabin-cover-001' }, output: { generation_id: 'demo-generation', status: 'queued', replayed: false, poll_after_seconds: 3 }, note: 'Submit once. Reusing the same request key and input returns the original generation.' },
  { name: 'Check', prompt: 'Check whether the mountain cabin image is ready.', tool: 'get_generation', input: { generation_id: 'demo-generation' }, output: { id: 'demo-generation', status: 'succeeded', outputs: [{ asset_id: 'demo-asset', mime_type: 'image/png' }] }, note: 'Poll for completion every three seconds or more. Keep the generation ID if your client disconnects.' },
  { name: 'Download', prompt: 'Give me a download link for the completed mountain cabin image.', tool: 'get_asset_url', input: { asset_id: 'demo-asset' }, output: { asset_id: 'demo-asset', url: '<temporary signed download URL>', expires_in_seconds: 3600 }, note: 'Fetch an authorized output through a temporary download link.' },
]

export default function MCPShowcase() {
  const [selected, setSelected] = useState(0)
  const [copied, setCopied] = useState(false)
  const step = steps[selected]
  const endpoint = 'https://api.gathos.com/mcp'
  async function copy() {
    try { await navigator.clipboard.writeText(endpoint); setCopied(true) }
    catch { setCopied(false) }
  }
  return <section id="mcp" className="dc-section dc-mcp" aria-labelledby="mcp-title">
    <div className="dc-mcp-intro"><small>Model Context Protocol</small><h2 id="mcp-title">Give your agent<br/><em>a creative toolkit.</em></h2><p>Discover, generate and download from your AI workflow. Connect Gathos to ChatGPT, Claude or your coding agent. Sign in with OAuth and choose which products your agent can use. Every connection shares your plan allowance.</p><a className="dc-action" href="/docs/mcp">Read the MCP guide ↗</a><p className="dc-mcp-label">Interactive walkthrough · simulated responses<br/>No sign-in needed for this demo. No generations are submitted.</p></div>
    <div className="dc-mcp-console">
      <div className="dc-mcp-bar"><span>Gathos / MCP</span><span>Demo</span></div>
      <div className="dc-mcp-steps" role="group" aria-label="MCP workflow steps">{steps.map((item, index) => <button type="button" key={item.name} aria-pressed={selected === index} onClick={() => setSelected(index)}>{index + 1}. {item.name}</button>)}</div>
      <div className="dc-mcp-code" aria-live="polite" aria-atomic="true"><small>Example prompt</small><blockquote className="dc-mcp-prompt">{step.prompt}</blockquote><small>Tool call / {step.tool}</small><pre><code>{JSON.stringify({ name: step.tool, arguments: step.input }, null, 2)}</code></pre><small>Example result</small><pre><code>{JSON.stringify(step.output, null, 2)}</code></pre><p>{step.note}</p></div>
      <details className="dc-mcp-config"><summary>Connect your MCP client</summary><p>In ChatGPT or Claude, add <code>https://api.gathos.com/mcp</code> as a remote server, choose OAuth, and sign in to Gathos to approve product access. <a href="/docs/mcp">Connection guide ↗</a></p><pre><code>{endpoint}</code></pre><button type="button" onClick={copy}>{copied ? 'Copied server URL' : 'Copy server URL'}</button><a href="/dashboard/connections">Manage connected apps ↗</a></details>
    </div>
  </section>
}
