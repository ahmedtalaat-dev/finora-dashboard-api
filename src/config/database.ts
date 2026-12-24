import mongoose, { ClientSession } from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(uri = env.MONGODB_URI): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  console.log("Disconnected from MongoDB");
}

export async function runInTransaction<T>(
  work: (session: ClientSession | null) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (
      message.includes(
        "Transaction numbers are only allowed on a replica set member",
      ) ||
      message.includes("sessions are not supported")
    ) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
