import { Db, MongoClient } from 'mongodb';
import { env } from './env.js';
import { logger } from './logger.js';

const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
let database: Db | undefined;

export async function connectMongo(): Promise<Db> {
  if (database) return database;
  await client.connect();
  database = client.db(env.MONGODB_DATABASE);
  await database.command({ ping: 1 });
  logger.info('MongoDB audit connection established');
  return database;
}

export function getMongoDatabase(): Db {
  if (!database) throw new Error('MongoDB has not been connected');
  return database;
}

export async function disconnectMongo(): Promise<void> {
  database = undefined;
  await client.close();
}
