import { config } from 'dotenv';
import { z } from 'zod';

config();

const envSchema = z.object({
  PORT: z.string().default('8080'),
  MONGODB_URI: z.string().min(1),
  BOT_TOKEN: z.string().min(1),
  JWT_SECRET: z.string().min(32),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const ENV = {
  port: Number.parseInt(parsed.data.PORT, 10) || 8080,
  mongoUri: parsed.data.MONGODB_URI,
  botToken: parsed.data.BOT_TOKEN,
  jwtSecret: parsed.data.JWT_SECRET,
};
