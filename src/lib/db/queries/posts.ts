import { db } from "../index.js"
import { posts, feedFollows, feeds } from "../schema.js"
import { eq, desc } from "drizzle-orm"

export async function createPost(post: {
  title: string
  url: string
  description?: string
  publishedAt?: Date
  feedId: string
}) {
  try {
    await db.insert(posts).values({
      title: post.title,
      url: post.url,
      description: post.description,
      publishedAt: post.publishedAt,
      feedId: post.feedId,
    })
  } catch {
    // ignore duplicate URLs
  }
}

export async function getPostsForUser(userId: string, limit: number) {
  return await db
    .select({
      title: posts.title,
      url: posts.url,
      description: posts.description,
      publishedAt: posts.publishedAt,
      feedName: feeds.name,
    })
    .from(posts)
    .innerJoin(feeds, eq(posts.feedId, feeds.id))
    .innerJoin(feedFollows, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.userId, userId))
    .orderBy(desc(posts.publishedAt))
    .limit(limit)
}