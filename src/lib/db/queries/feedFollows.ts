import { db } from "../index.js"
import { feedFollows, users, feeds } from "../schema.js"
import { eq, and } from "drizzle-orm"

export async function createFeedFollow(userId: string, feedId: string) {
  const result = await db
    .insert(feedFollows)
    .values({
      userId,
      feedId,
    })
    .returning()

  const follow = result[0]

  const joined = await db
    .select({
      feedName: feeds.name,
      userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.id, follow.id))

  return joined[0]
}

export async function getFeedFollowsForUser(userId: string) {
  return await db
    .select({
      feedName: feeds.name,
      userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .where(eq(feedFollows.userId, userId))
}

export async function getFeedByUrl(url: string) {
  const result = await db
    .select()
    .from(feeds)
    .where(eq(feeds.url, url))

  return result[0]
}

export async function deleteFeedFollow(userId: string, url: string) {
  const feed = await db
    .select()
    .from(feeds)
    .where(eq(feeds.url, url))

  if (feed.length === 0) {
    throw new Error("Feed not found")
  }

  await db
    .delete(feedFollows)
    .where(
      and(
        eq(feedFollows.userId, userId),
        eq(feedFollows.feedId, feed[0].id)
      )
    )
}