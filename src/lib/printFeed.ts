import { Feed } from "./db/schema.js"
import { User } from "./db/schema.js"

export function printFeed(feed: Feed, user: User) {
  console.log("Feed:")
  console.log(`  ID: ${feed.id}`)
  console.log(`  Created: ${feed.createdAt}`)
  console.log(`  Updated: ${feed.updatedAt}`)
  console.log(`  Name: ${feed.name}`)
  console.log(`  URL: ${feed.url}`)
  console.log(`  User: ${user.name}`)
}