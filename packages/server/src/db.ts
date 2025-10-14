import mongoose from 'mongoose';
import { ENV } from './env.js';

export const connectMongo = async (): Promise<typeof mongoose> => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(ENV.mongoUri);
  return mongoose;
};
