// Unique language codes in Gathos-Omnivoice/omnivoice/utils/lang_map.py (LANG_IDS).
const speechLanguages = 646
// 2026-11-28 snapshot. Count succeeded generation rows, distinct asset IDs linked
// with role=output to those rows, and distinct normalized output MIME types.
const stats = [
  { value: speechLanguages, label: 'Text-to-speech languages', detail: 'Languages supported for voice synthesis' },
  { value: '543K+', label: 'Successful generations', detail: 'Jobs completed successfully on Gathos' },
  { value: '157K+', label: 'Output assets created', detail: 'Distinct files from successful generations' },
  { value: 7, label: 'Recorded output formats', detail: 'PNG, WAV, MP4, JSON, TXT, SRT and CSV' },
]
const tools = ['Claude Code', 'Cursor', 'Windsurf', 'Gemini CLI', 'OpenClaw', 'Aider', 'GitHub Copilot', 'ChatGPT Custom GPTs', 'Continue']

export default function TrustBar() {
  return <section className="dc-stats" aria-label="Gathos in numbers">
    <dl className="dc-stat-grid">
      {stats.map(({ value, label, detail }) => <div key={label}>
        <dt>{label}</dt>
        <dd className="dc-stat-value font-editorial">{value}</dd>
        <dd className="dc-stat-detail">{detail}</dd>
      </div>)}
    </dl>
    <h2 className="dc-tools-title">Tools for your agent workflow</h2>
    <div className="dc-tools-strip">
      <div className="dc-tools-track">
        {[false, true].map(duplicate => <ul key={String(duplicate)} aria-hidden={duplicate || undefined}>
          {tools.map(name => <li key={name}>{name}</li>)}
        </ul>)}
      </div>
    </div>
  </section>
}
