import { DASHBOARD_URL } from '../lib/urls.js'
// Footer columns. The "deep" cohort columns (Compare, Alternatives,
// Industries, Tools) are sitewide internal links — every page on the
// site funnels link equity into these via the footer, which is the
// single biggest SEO lever short of getting external backlinks.
//
// Each cohort points to (a) its hub/index page and (b) the top 3-4
// highest-conversion-intent slugs in that cohort. We deliberately
// don't dump every URL in the footer — that dilutes the signal and
// makes the page heavy. The hub pages are where every slug lives.
export const columns = [
  {
    title: 'Product',
    links: [
      { label: 'APIs', href: '/#apis' },
      { label: 'Documentation', href: "/docs" },
      { label: 'Video API', href: '/skills/text-to-video-api' },
      { label: 'Skills', href: '/skills' },
      { label: 'Pricing', href: '/#pricing' },
      { label: 'Sign in', href: (DASHBOARD_URL + "/login/") },
    ],
  },
  {
    title: 'Compare',
    links: [
      { label: 'All comparisons', href: '/compare' },
      { label: 'Gathos vs ElevenLabs', href: '/compare/gathos-vs-elevenlabs' },
      { label: 'Gathos vs Midjourney', href: '/compare/gathos-vs-midjourney-api' },
      { label: 'Gathos vs Veo 3', href: '/compare/gathos-vs-veo-3' },
      { label: 'Gathos vs Seedance', href: '/compare/gathos-vs-seedance' },
    ],
  },
  {
    title: 'Alternatives',
    links: [
      { label: 'All roundups', href: '/alternatives' },
      { label: 'ElevenLabs alternatives', href: '/alternatives/elevenlabs' },
      { label: 'Midjourney alternatives', href: '/alternatives/midjourney' },
      { label: 'Nano Banana Pro alternatives', href: '/alternatives/nano-banana-pro' },
      { label: 'Fal.ai alternatives', href: '/alternatives/fal' },
    ],
  },
  {
    title: 'Industries',
    links: [
      { label: 'All industries', href: '/industry' },
      { label: 'Audiobook narration', href: '/industry/audiobook-narration' },
      { label: 'Real estate listings', href: '/industry/real-estate-listings' },
      { label: 'Indie game assets', href: '/industry/indie-game-assets' },
      { label: 'Course creators', href: '/industry/course-creators' },
    ],
  },
  {
    title: 'Voices',
    links: [
      { label: 'All languages', href: '/voice' },
      { label: 'Hindi voice cloning', href: '/voice/hindi' },
      { label: 'Brazilian Portuguese', href: '/voice/brazilian-portuguese' },
      { label: 'Tamil voice cloning', href: '/voice/tamil' },
      { label: 'Arabic voice cloning', href: '/voice/arabic' },
    ],
  },
  {
    title: 'For Agents',
    links: [
      { label: 'MCP documentation', href: '/docs/mcp' },
      { label: 'Claude Code', href: '/for/claude-code' },
      { label: 'Cursor', href: '/for/cursor' },
      { label: 'Windsurf', href: '/for/windsurf' },
      { label: 'Gemini CLI', href: '/for/gemini-cli' },
      { label: 'GitHub Copilot', href: '/for/github-copilot' },
    ],
  },
  {
    title: 'Tools',
    links: [
      { label: 'All tools', href: '/tools' },
      { label: 'Savings calculator', href: '/tools/savings-calculator' },
      { label: 'AI pricing tracker', href: '/tools/ai-pricing-tracker' },
      { label: 'AI watermark remover', href: '/tools/ai-watermark-remover' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'AI image text guide', href: '/blog/long-text-in-ai-images' },
      { label: 'Voice cloning guide', href: '/blog/zero-shot-voice-cloning-600-languages' },
      { label: 'News', href: 'https://news.gathos.com', external: true },
      { label: 'Partner Programme', href: '/affiliate' },
      { label: 'About', href: '/legal?tab=about' },
      { label: 'FAQ', href: '/legal?tab=faq' },
      { label: 'Privacy', href: '/legal?tab=privacy' },
      { label: 'Terms', href: '/legal?tab=terms' },
      { label: 'Refund', href: '/legal?tab=refund' },
    ],
  },
]

