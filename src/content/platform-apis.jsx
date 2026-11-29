export const apis = [
  {
    swatch: 'matcha',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
      </svg>
    ),
    title: 'Image API',
    desc: 'Pixel-perfect images with text that actually reads, built for posters, ads, UI mockups, slides, thumbnails and diagrams.',
    features: [
      'Spelling-exact long text inside generated visuals',
      'Brand layouts, product mockups and editorial styles',
      'Transparent PNG, custom sizes and batch workflows',
      'Async job API with queue ETA and stable JSON responses',
      'Flat-rate usage for agent pipelines',
    ],
  },
  {
    swatch: 'lavender',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 8h.01M12 8h.01M16 8h.01" /><path d="M7 16l3-3 2 2 3-4 2 5" />
      </svg>
    ),
    title: 'Image-to-Image API',
    desc: 'Creator image editing for agents that need to alter source images, combine references, restyle assets and preserve continuity.',
    features: [
      'Edit existing product, character, scene and campaign images',
      'Upload source images to R2, then pass image1_path to the API',
      'Combine references and keep important visual details intact',
      'Dedicated i2i_live keys and Creator-plan access control',
      'Async job polling with hosted result.image_url outputs',
    ],
  },
  {
    swatch: 'slushie',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="22" />
      </svg>
    ),
    title: 'Voice API',
    desc: 'Zero-shot voice cloning from a short sample, plus natural text-to-speech across 600+ languages and accents.',
    features: [
      'Clone from a short reference sample',
      '600+ languages and accents supported',
      'Streaming-friendly TTS for agents and apps',
      'Upload once, call the voice by name',
      'Consistent narration for long-form pipelines',
    ],
  },
  {
    swatch: 'ube',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="m22 8-6 4 6 4V8Z" />
        <rect x="2" y="6" width="14" height="12" rx="2" />
        <path d="M6 10h4M6 14h2" />
      </svg>
    ),
    title: 'Video API',
    desc: 'Text-to-video and image-to-video for short clips, with styles, generated audio controls and agent-ready polling.',
    features: [
      'Text-to-video and image-to-video request modes',
      'Generated audio on by default, optional video-only output',
      'Friendly styles including Anime, Cinematic, Ghibli and Wool',
      'Queue ETA, status polling and hosted video URLs',
      'Creator includes Pro image and voice access',
    ],
  },
  {
    id: 'speech-to-text',
    swatch: 'matcha',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="18" rx="3" />
        <path d="M6 9v2m3-4v6m3-4v2m3-1h3M6 17h12" />
      </svg>
    ),
    title: 'Speech-to-Text API',
    desc: 'Turn recorded speech into a transcript for interviews, captions and searchable notes.',
    features: [
      'Upload an audio file or submit a public audio URL',
      'Use WAV, MP3, FLAC, M4A, OGG, AAC or WebM',
      'Include timestamps to align text with the recording',
      'Poll the transcription job for its result',
      'Download JSON, TXT, SRT subtitles or CSV',
    ],
  },
]
