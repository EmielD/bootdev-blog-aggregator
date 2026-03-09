import { db } from "../index.js"
import { feeds, users } from "../schema.js"
import { asc, eq, sql } from "drizzle-orm"

export async function createFeed(name: string, url: string, userId: string) {
  const result = await db
    .insert(feeds)
    .values({
      name,
      url,
      userId,
    })
    .returning()

  return result[0]
}

export async function getFeeds() {
  const result = await db
    .select({
      feedName: feeds.name,
      url: feeds.url,
      userName: users.name,
    })
    .from(feeds)
    .innerJoin(users, eq(feeds.userId, users.id))

  return result
}

export async function getFeedByUrl(url: string) {
  const result = await db
    .select()
    .from(feeds)
    .where(eq(feeds.url, url))

  return result[0]
}

export async function markFeedFetched(feedId: string) {
  await db
    .update(feeds)
    .set({
      lastFetchedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(feeds.id, feedId))
}

export async function getNextFeedToFetch() {
  const result = await db
    .select()
    .from(feeds)
    .orderBy(sql`${feeds.lastFetchedAt} NULLS FIRST`, asc(feeds.lastFetchedAt))
    .limit(1)

  return result[0]
}