import { setUser } from "./config.js"
import { createUser, getUserByName, deleteAllUsers, getUsers } from "./lib/db/queries/users.js"
import { readConfig } from "./config.js"
import { fetchFeed } from "./lib/rss.js"
import { createFeed, getFeeds, getFeedByUrl } from "./lib/db/queries/feeds.js"
import { printFeed } from "./lib/printFeed.js"
import { createFeedFollow, getFeedFollowsForUser, deleteFeedFollow } from "./lib/db/queries/feedFollows.js"
import { User } from "./lib/db/schema.js"
import { parseDuration, scrapeFeeds } from "./lib/scraper.js"
import { getPostsForUser } from "./lib/db/queries/posts.js"


type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>
type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>

type CommandsRegistry = Record<string, CommandHandler>

async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("username required")
  }

  const username = args[0]

  const user = await getUserByName(username)

  if (!user) {
    throw new Error("user does not exist")
  }

  setUser(username)

  console.log(`User set to ${username}`)
}

function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
) {
  registry[cmdName] = handler
}

async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const handler = registry[cmdName]

  if (!handler) {
    throw new Error(`unknown command: ${cmdName}`)
  }

  await handler(cmdName, ...args)
}

function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const config = readConfig()

    if (!config.currentUserName) {
      throw new Error("no user logged in")
    }

    const user = await getUserByName(config.currentUserName)

    if (!user) {
      throw new Error("user not found")
    }

    await handler(cmdName, user, ...args)
  }
}

async function main() {
  const registry: CommandsRegistry = {}

  registerCommand(registry, "login", handlerLogin)
  registerCommand(registry, "register", handlerRegister)
  registerCommand(registry, "reset", handlerReset)
  registerCommand(registry, "users", handlerUsers)
  registerCommand(registry, "agg", handlerAgg)
  registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed))
  registerCommand(registry, "feeds", handlerFeeds)
  registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow))
  registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing))
  registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow))
  registerCommand(registry, "browse", middlewareLoggedIn(handlerBrowse)
)

  const args = process.argv.slice(2)

  if (args.length < 1) {
    console.error("not enough arguments")
    process.exit(1)
  }

  const cmdName = args[0]
  const cmdArgs = args.slice(1)

  try {
    await runCommand(registry, cmdName, ...cmdArgs)
  } catch (err) {
    console.error((err as Error).message)
    process.exit(1)
  }

  process.exit(0)
}

async function handlerRegister(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) {
    throw new Error("username required")
  }

  const username = args[0]

  const existingUser = await getUserByName(username)

  if (existingUser) {
    throw new Error("user already exists")
  }

  const user = await createUser(username)

  setUser(username)

  console.log("User created:")
  console.log(user)
}

async function handlerReset(cmdName: string, ...args: string[]): Promise<void> {
  await deleteAllUsers()
  console.log("Users table reset")
}

async function handlerUsers(cmdName: string, ...args: string[]): Promise<void> {
  const users = await getUsers()
  const config = readConfig()

  for (const user of users) {
    if (user.name === config.currentUserName) {
      console.log(`* ${user.name} (current)`)
    } else {
      console.log(`* ${user.name}`)
    }
  }
}

async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length < 1) {
    throw new Error("usage: agg <time_between_reqs>");
  }

  const timeBetweenRequests = parseDuration(args[0]);

  console.log(`Collecting feeds every ${args[0]}`);

  // run immediately
  await scrapeFeeds().catch((err) => {
    console.error("Error scraping feeds:", err);
  });

  // run on interval
  const interval = setInterval(() => {
    scrapeFeeds().catch((err) => {
      console.error("Error scraping feeds:", err);
    });
  }, timeBetweenRequests);

  // wait for CTRL+C
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("\nShutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}

async function handlerAddFeed(
  cmdName: string,
  user: User,
  ...args: string[]
) {
  if (args.length < 2) {
    throw new Error("usage: addfeed <name> <url>")
  }

  const [name, url] = args

  const feed = await createFeed(name, url, user.id)

  printFeed(feed, user)

  const follow = await createFeedFollow(user.id, feed.id)

  console.log(`User ${follow.userName} is now following ${follow.feedName}`)
}

async function handlerFeeds(cmdName: string, ...args: string[]) {
  const feeds = await getFeeds()

  for (const feed of feeds) {
    console.log(`Name: ${feed.feedName}`)
    console.log(`URL: ${feed.url}`)
    console.log(`User: ${feed.userName}`)
    console.log("")
  }
}

async function handlerFollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 1) {
    throw new Error("usage: follow <url>")
  }

  const url = args[0]
  const feed = await getFeedByUrl(url)

  if (!feed) {
    throw new Error("feed not found")
  }

  const follow = await createFeedFollow(user.id, feed.id)

  console.log(`User ${follow.userName} is now following ${follow.feedName}`)
}

async function handlerFollowing(cmdName: string, user: User, ...args: string[]) {
  const follows = await getFeedFollowsForUser(user.id)

  for (const follow of follows) {
    console.log(follow.feedName)
  }
}

async function handlerUnfollow(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  if (args.length < 1) {
    throw new Error("usage: unfollow <url>")
  }

  const url = args[0]

  await deleteFeedFollow(user.id, url)

  console.log(`Unfollowed ${url}`)
}

async function handlerBrowse(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  const limit = args.length > 0 ? parseInt(args[0]) : 2

  const posts = await getPostsForUser(user.id, limit)

  for (const post of posts) {
    console.log(post.title)
    console.log(post.url)
    console.log(post.feedName)
    console.log("")
  }
}

main()