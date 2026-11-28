import { DASHBOARD_URL } from '../lib/urls'

export const signup = DASHBOARD_URL + '/login?signup=1'
export const playground = DASHBOARD_URL + '/playground/'
export const art = (group, name) => '/discovery/' + group + '/' + name + '.webp'
export const heroes = [
  ['image', 'Image generation', 'Gathos Image', 'From an idea to an image worth stopping for.', '#image'],
  ['video', 'Video + audio', 'Video. With a voice.', 'Text-to-video with generated audio. Creator only.', '#video'],
  ['speech', 'Speech / voice cloning', 'Sound like yourself', 'Discover speech, preset voices and voice cloning.', '#speech'],
]
export const skills = [
  ['slides', 'Idea → presentation', 'Idea-to-Presentation', '.pptx + narrated .mp4'],
  ['summit', 'Script → long-form', 'YouTube Video Factory', 'Landscape .mp4 + thumbnail'],
  ['reel', 'Script → vertical story', 'Script-to-Reel', 'Vertical .mp4'],
]
// Each group forms one desktop gallery column. Heights are relative to a 320px card.
export const imageColumns = [
  [['train', 'Cinematic', 'After the last train', 'Cinematic', 388], ['spaces', 'Spaces', 'Soft architecture', 'Landscapes', 223], ['perfume', 'Product', 'Liquid light', 'Product', 275]],
  [['fish', '3D / surreal', 'A little out of this world', '3D & illustration', 246], ['fashion', 'Fashion', 'Electric bloom', 'Fashion', 412], ['shoe', 'Product', 'Objects of tomorrow', 'Product', 227]],
  [['lake', 'Landscape', 'The quiet between', 'Landscapes', 312], ['cherries', 'Editorial', 'Never ordinary', 'Product', 256], ['character', 'Character', 'Future folklore', 'Portraits', 317]],
  [['portrait', 'Portrait', 'Chrome reverie', 'Portraits', 402], ['travel', 'Travel', 'Off the grid', 'Cinematic', 261], ['moon', 'Illustration', 'Small world, big mood', '3D & illustration', 222]],
]
export const videoConcepts = [
  ['city', 'Sci-fi', 'A world after dark', 'Stories', 'neo-noir-detective-cinematic'],
  ['coast', 'Travel', 'The coast is calling', 'Travel', 'forest-stream-natural-audio-broll'],
  ['run', 'Sport', 'Run into the light', 'Stories', 'hindi-speaker-creator-video'],
  ['wild', 'Nature', 'Wild, by nature', 'Nature', 'forest-stream-natural-audio-broll'],
  ['coffee', 'Product story', 'Something is brewing', 'Product', 'egg-sizzle-foley-macro-shot'],
  ['orbit', 'Surreal', 'Another kind of orbit', 'Surreal', 'pixar-style-animated-short'],
]
