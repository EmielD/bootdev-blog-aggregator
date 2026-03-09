import { getNextFeedToFetch, markFeedFetched } from "./db/queries/feeds.js"
import { fetchFeed } from "./rss.js"
import { createPost } from "./db/queries/posts.js"

export async function scrapeFeeds() {
  const feed = await getNextFeedToFetch()

  if (!feed) {
    console.log("No feeds found")
    return
  }

  console.log(`Fetching ${feed.name}...`)

  await markFeedFetched(feed.id)

  const rss = await fetchFeed(feed.url)

  for (const item of rss.items) {
    let publishedAt: Date | undefined

    try {
      publishedAt = item.pubDate ? new Date(item.pubDate) : undefined
    } catch {
      publishedAt = undefined
    }

    await createPost({
      title: item.title,
      url: item.link,
      description: item.description,
      publishedAt,
      feedId: feed.id,
    })
  }
}

export function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/
  const match = durationStr.match(regex)

  if (!match) {
    throw new Error("invalid duration")
  }

  const value = parseInt(match[1])
  const unit = match[2]

  switch (unit) {
    case "ms":
      return value
    case "s":
      return value * 1000
    case "m":
      return value * 60 * 1000
    case "h":
      return value * 60 * 60 * 1000
    default:
      throw new Error("invalid duration")
  }
}