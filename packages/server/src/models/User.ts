import { Schema, model, type Document } from 'mongoose';

export interface UserDocument extends Document {
  telegramId: number;
  firstName?: string;
  lastName?: string;
  username?: string;
  languageCode?: string;
  photoUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserDocument>(
  {
    telegramId: { type: Number, required: true, unique: true },
    firstName: String,
    lastName: String,
    username: String,
    languageCode: String,
    photoUrl: String,
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

// Индексы для оптимизации запросов
UserSchema.index({ telegramId: 1 });
UserSchema.index({ username: 1 });
UserSchema.index({ createdAt: -1 });

export const UserModel = model<UserDocument>('User', UserSchema);
