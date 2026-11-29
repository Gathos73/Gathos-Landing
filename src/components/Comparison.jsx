import { Heading } from '../discovery/Showcase'

const COLUMNS = ['Gathos', 'Nano Banana', 'ElevenLabs', 'Veo 3']

const ROWS = [
  {
    feature: 'Pixel-perfect long text in images',
    values: ['yes', 'limited', 'none', 'none'],
  },
  {
    feature: 'Voice cloning across 600+ languages',
    values: ['yes', 'none', 'partial', 'none'],
  },
  {
    feature: 'Speech-to-text with timestamps',
    values: ['yes', 'none', 'yes', 'none'],
  },
  {
    feature: 'Image-to-image editing and reference workflows',
    values: ['yes', 'limited', 'none', 'none'],
  },
  {
    feature: 'Text-to-video with generated audio controls',
    values: ['yes', 'none', 'none', 'partial'],
  },
  {
    feature: 'One platform for image editing, voice and video',
    values: ['yes', 'none', 'none', 'none'],
  },
  {
    feature: 'Flat-rate pricing for agent pipelines',
    values: ['yes', 'limited', 'limited', 'limited'],
  },
  {
    feature: 'Agent-native REST endpoints and async jobs',
    values: ['yes', 'partial', 'partial', 'partial'],
  },
]

const labels = { yes: 'Yes', partial: 'Partial', limited: 'Limited' }

export default function Comparison() {
  return (
    <section id="compare" className="dc-section dc-overview">
      <Heading label="The comparison" title={<>One stack instead of <em>separate tools.</em></>}
        note="A clearer view of where Gathos fits when your agent needs image editing, voice, video and transcription from the same workflow." />
      <div className="dc-compare-scroll" tabIndex={0} role="region" aria-label="Capability comparison">
        <table aria-label="Creative platform capabilities">
          <thead>
            <tr>
              <th scope="col">Capability</th>
              {COLUMNS.map(column => <th key={column} scope="col">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ feature, values }) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                {values.map((value, i) => (
                  <td key={COLUMNS[i]}>
                    {labels[value] ? <span className={`dc-mark dc-mark-${value}`}>{labels[value]}</span>
                      : <><span aria-hidden="true">–</span><span className="sr-only">Not offered</span></>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
