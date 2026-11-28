import { assetUrl } from '../lib/assets'
import { DASHBOARD_URL } from '../lib/urls'

export const signup = DASHBOARD_URL + '/login?signup=1'
export const playground = DASHBOARD_URL + '/playground/'
const covers = {
  'heroes/image': '/discovery/generated/copper-editorial.webp',
  'heroes/video': '/discovery/videos/minecraft-rain-citadel.jpg',
  'banners/trial': '/discovery/generated/kelp-garden.webp',
  'banners/statement': '/discovery/generated/shape-museum.webp',
  'banners/motion': '/discovery/videos/watercolor-rose-dunes.jpg',
}
const usePublicAssets = import.meta.env.VITE_DISCOVERY_CDN === 'true'
function mediaUrl(path) {
  return usePublicAssets ? assetUrl(path) : path
}
export const art = (group, name) => mediaUrl(covers[group + '/' + name] || '/discovery/' + group + '/' + name + '.webp')
export function videoUrl(id, poster = false) {
  return mediaUrl('/discovery/videos/' + id + (poster ? '.jpg' : '.mp4'))
}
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
export const videoConcepts = [
  { id: 'minecraft-rain-citadel', style: 'Voxel', title: 'Rain over the citadel' },
  { id: 'paper-jellyfish-lantern', style: 'Papercraft', title: 'A jellyfish made of light' },
  { id: 'watercolor-rose-dunes', style: 'Watercolor', title: 'Rose dunes in watercolor' },
  { id: 'chibi-lantern-fox', style: 'Animation', title: 'The little lantern fox' },
  { id: 'cgi-opal-speaker', style: 'CGI', title: 'Opal speaker study' },
  { id: 'clay-marble-run', style: 'Clay', title: 'Down the marble run' },
]
