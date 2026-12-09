import { getMongoDatabase } from '../../../config/mongo.js';

export const mongoHealthRepository = {
  async check(): Promise<boolean> {
    try {
      await getMongoDatabase().command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  },
};
