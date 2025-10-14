import crypto from 'node:crypto';

export interface TelegramUserPayload {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

export interface TelegramValidationResult {
  valid: boolean;
  user?: TelegramUserPayload;
  authDate?: number;
}

const buildDataCheckString = (params: URLSearchParams) =>
  Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

export const validateTelegramInitData = (
  initData: string,
  botToken: string,
): TelegramValidationResult => {
  if (!initData) {
    return { valid: false };
  }

  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get('hash');
  if (!hash) {
    return { valid: false };
  }
  urlParams.delete('hash');

  const dataCheckString = buildDataCheckString(urlParams);
  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();
  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (computedHash !== hash) {
    return { valid: false };
  }

  const userParam = urlParams.get('user');
  const authDate = Number.parseInt(urlParams.get('auth_date') ?? '0', 10);
  let user: TelegramUserPayload | undefined;
  if (userParam) {
    try {
      user = JSON.parse(userParam) as TelegramUserPayload;
    } catch (error) {
      return { valid: false };
    }
  }

  return {
    valid: true,
    user,
    authDate: Number.isFinite(authDate) ? authDate : undefined,
  };
};
