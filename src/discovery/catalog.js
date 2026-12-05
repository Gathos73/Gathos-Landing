import { assetUrl } from '../lib/assets'
import { DASHBOARD_URL } from '../lib/urls'

export const signup = DASHBOARD_URL + '/login?signup=1'
export const playground = DASHBOARD_URL + '/playground/'
const mediaFolder = '/landing/v2'

export function art(folder, name) {
  return assetUrl(`${mediaFolder}/${folder}/${name}.webp`)
}

export function videoUrl(id, poster = false) {
  const path = poster ? 'posters/' + id + '.jpg' : 'clips/' + id + '.mp4'
  return assetUrl(`${mediaFolder}/video/${path}`)
}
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
