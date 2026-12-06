export const HOMEPAGE_FAQS = [
  {
    q: 'What is Gathos?',
    a: 'Gathos gives your app or AI agent five ways to work with media. It can generate images, edit an existing image, turn text into speech, transcribe audio, and generate video. You can try image generation, speech synthesis, and video in the web playground.',
  },
  {
    q: 'How much does Gathos cost, and what does each plan include?',
    a: 'Starter costs $9 per month and includes text-to-speech and speech-to-text. Pro costs $19 per month and adds image generation. Creator costs $49 per month and includes everything in Pro, plus image editing and video generation. Each plan card shows the monthly limits for its products.',
  },
  {
    q: 'What can I try for free?',
    a: 'A new account gets five free generations per product. They have no expiry, require no card, and are shared across the playground and your API keys. If you start your first recurring subscription, you also get a seven-day trial after adding a payment method. Cancel before the trial ends to avoid the first subscription charge.',
  },
  {
    q: 'Which AI agents work with Gathos?',
    a: 'Any agent that can make HTTPS requests and send a bearer token can use the API. For example, you can give Claude Code or Gemini CLI a Gathos API key for the product you want to use.',
  },
  {
    q: 'How do the monthly limits work?',
    a: 'Each plan card shows how much you can use each product over 30 days if you use that product on its own. Products also share a plan limit within each four-hour window. Using several products in the same window draws from that shared limit.',
  },
  {
    q: 'Which plan includes voice cloning?',
    a: 'Starter, Pro, and Creator all include voice cloning through text-to-speech. Choose a preset voice, or upload 5–30 seconds of clear speech from a voice you own or have permission to use. Speech generated with a custom voice counts toward your text-to-speech limit.',
  },
  {
    q: 'Which languages does text-to-speech support?',
    a: 'Gathos text-to-speech supports more than 600 languages and accents. You can try a short passage in the playground to hear how a voice handles your language and pronunciation.',
  },
  {
    q: 'Can I generate a video from an image?',
    a: 'Yes. With Creator, you can start with a reference image or a text prompt. You can include generated audio or request a silent clip.',
  },
  {
    q: 'Can I put text inside a generated image?',
    a: 'Yes. Include the exact wording in your prompt and describe where it should appear. For a poster, for example, specify the headline, date, and venue. Check the spelling and layout in the finished image before publishing.',
  },
  {
    q: 'What image sizes can I generate?',
    a: 'The Image API defaults to a 1024 × 1024 PNG. For a custom size, choose a width and height from 512 to 2048 pixels, each divisible by 16. For example, use 1024 × 1280 for a portrait or 1536 × 864 for a landscape.',
  },
  {
    q: 'Where can I find the agent skills?',
    a: 'The Agent skills page in the documentation shows their availability. Installable skills are coming soon. You can use the REST API directly with your agent today.',
  },
  {
    q: 'Is Gathos open source?',
    a: 'Gathos is a proprietary hosted service. You can integrate it into your own software using the public API documentation and your account’s API keys.',
  },
]
