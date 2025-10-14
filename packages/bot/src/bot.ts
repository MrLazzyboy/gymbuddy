import { Bot, InlineKeyboard } from 'grammy';
import { BOT_ENV } from './env.js';
import { parseExerciseInput } from './parsers.js';

const bot = new Bot(BOT_ENV.token);

const todayIso = () => new Date().toISOString().slice(0, 10);
const yesterdayIso = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().slice(0, 10);
};

const buildWorkoutKeyboard = (date: string) =>
  new InlineKeyboard()
    .webApp('Открыть мини-апп', `${BOT_ENV.webAppUrl}/workout?date=${date}`)
    .row()
    .text('+ сет', `add_set:${date}`)
    .text('Завершить', `finish:${date}`);

bot.command('start', async (ctx) => {
  const keyboard = new InlineKeyboard().webApp('Открыть GymBuddy', BOT_ENV.webAppUrl);
  await ctx.reply('Добро пожаловать в GymBuddy! Записывай тренировки прямо в Telegram.', {
    reply_markup: keyboard,
  });
});

bot.command('today', async (ctx) => {
  const date = todayIso();
  await ctx.reply(`Тренировка на ${date}`, { reply_markup: buildWorkoutKeyboard(date) });
});

bot.command('yesterday', async (ctx) => {
  const date = yesterdayIso();
  await ctx.reply(`Посмотреть тренировку за ${date}`, {
    reply_markup: buildWorkoutKeyboard(date),
  });
});

bot.command('finish', async (ctx) => {
  await ctx.reply('Готово! Проверь детали тренировки в мини-апе.');
});

bot.on('callback_query:data', async (ctx) => {
  const [action, date] = ctx.callbackQuery.data.split(':');
  if (action === 'add_set') {
    await ctx.answerCallbackQuery({ text: 'Введи упражнение и сет, например: "жим 80x5@7"' });
  }
  if (action === 'finish') {
    await ctx.answerCallbackQuery({ text: `Сессия ${date} сохранена!` });
  }
});

bot.on('message:text', async (ctx) => {
  const parsed = parseExerciseInput(ctx.message.text);
  if (!parsed.exercise || parsed.sets.length === 0) {
    await ctx.reply('Укажи упражнение и сет, например "присед 100x5@8".');
    return;
  }
  const sets = parsed.sets
    .map((set, index) => {
      const parts = [`#${index + 1}: ${set.weight ?? 'bw'}x${set.reps}`];
      if (set.rpe !== null && set.rpe !== undefined) {
        parts.push(`@${set.rpe}`);
      }
      if (set.warmup) {
        parts.push('разминка');
      }
      return parts.join(' ');
    })
    .join('\n');
  await ctx.reply(`Принял для ${parsed.exercise}:\n${sets}`, {
    reply_markup: buildWorkoutKeyboard(todayIso()),
  });
});

bot.start();
