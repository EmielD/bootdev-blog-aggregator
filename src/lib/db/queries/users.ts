import { db } from "..";
import { users } from "../schema";
import { eq } from "drizzle-orm"
import { randomUUID } from "crypto"

export async function createUser(name: string) {
  const [result] = await db.insert(users).values({
    id: randomUUID(),
    name: name,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning()

  return result
}

export async function getUserByName(name: string) {
  const [user] = await db.select().from(users).where(eq(users.name, name))
  return user
}

export async function deleteAllUsers() {
  await db.delete(users)
}

export async function getUsers() {
  return await db.select().from(users)
}