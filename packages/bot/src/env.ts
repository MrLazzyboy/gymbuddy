import { config } from 'dotenv';
import { z } from 'zod';

config();

const schema = z.object({
  BOT_TOKEN: z.string().min(1),
  API_BASE_URL: z.string().url(),
  WEBAPP_URL: z.string().url(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid bot env', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid env');
}

export const BOT_ENV = {
  token: parsed.data.BOT_TOKEN,
  apiBaseUrl: parsed.data.API_BASE_URL,
  webAppUrl: parsed.data.WEBAPP_URL,
};
