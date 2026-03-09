# Gator – RSS Blog Aggregator

gator is a simple command-line RSS feed aggregator built with **Node.js**, **TypeScript**, **PostgreSQL**, and **Drizzle ORM**.

It lets users follow RSS feeds, automatically fetch new posts, and browse them from the terminal.

## Setup

Install dependencies:

```bash
npm install
```

Set your PostgreSQL connection string in a `.env` file:

```
DATABASE_URL=postgres://username:password@localhost:5432/gator
```

Run database migrations:

```bash
npx drizzle-kit migrate
```

## Usage

Run commands with:

```bash
npm run start <command>
```

### User

Register a user:

```bash
npm run start register <name>
```

Login:

```bash
npm run start login <name>
```

### Feeds

Add a feed:

```bash
npm run start addfeed "<name>" <url>
```

List feeds:

```bash
npm run start feeds
```

Follow a feed:

```bash
npm run start follow <url>
```

Unfollow a feed:

```bash
npm run start unfollow <url>
```

### Aggregator

Start fetching feeds repeatedly:

```bash
npm run start agg 30s
```

Stop with `Ctrl + C`.

### Browse posts

View recent posts:

```bash
npm run start browse
```

Limit results:

```bash
npm run start browse 5
```
