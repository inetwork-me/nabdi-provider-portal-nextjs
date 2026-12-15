import { actionRoute } from '@/lib/server/actions'
import { savePhoto } from '@/lib/server/settings-actions'

/** POST { file } adds a photo · { remove: index } drops one · { main: index } moves it to the front (org admin, max 8, Q32). → { photos } */
export const POST = actionRoute('facility', savePhoto)
