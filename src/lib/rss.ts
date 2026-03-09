import { XMLParser } from "fast-xml-parser"

export type RSSItem = {
  title: string
  link: string
  description: string
  pubDate: string
}

export type RSSFeed = {
  title: string
  link: string
  description: string
  items: RSSItem[]
}

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  const res = await fetch(feedURL, {
    headers: {
      "User-Agent": "gator",
    },
  })

  const xml = await res.text()

  const parser = new XMLParser()
  const parsed = parser.parse(xml)

  if (!parsed.rss || !parsed.rss.channel) {
    throw new Error("invalid RSS feed: missing channel")
  }

  const channel = parsed.rss.channel

  const { title, link, description } = channel

  if (!title || !link || !description) {
    throw new Error("invalid RSS feed metadata")
  }

  let itemsRaw = []

  if (channel.item) {
    itemsRaw = Array.isArray(channel.item) ? channel.item : [channel.item]
  }

  const items: RSSItem[] = []

  for (const item of itemsRaw) {
    const { title, link, description, pubDate } = item

    if (!title || !link || !description || !pubDate) {
      continue
    }

    items.push({
      title,
      link,
      description,
      pubDate,
    })
  }

  return {
    title,
    link,
    description,
    items,
  }
}