import { actionRoute } from '@/lib/server/actions'
import { articleFeedback } from '@/lib/server/help'

/** POST { articleId, helpful } — «أفادك المقال؟» (409 alreadyVoted). → { articleId, helpful } */
export const POST = actionRoute(null, articleFeedback, { need: 'any' })
