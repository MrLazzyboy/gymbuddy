import { Schema, model, type Document } from 'mongoose';
import { BodyPart, ExerciseType } from 'shared/types.js';

export interface ExerciseDocument extends Document {
  name: string;
  bodyPart: BodyPart;
  type: ExerciseType;
  userId?: string;
  isPublic: boolean;
  aliases?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ExerciseSchema = new Schema<ExerciseDocument>(
  {
    name: { type: String, required: true },
    bodyPart: { type: String, enum: Object.values(BodyPart), required: true },
    type: { type: String, enum: Object.values(ExerciseType), required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    isPublic: { type: Boolean, default: false },
    aliases: { type: [String], default: [] },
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

ExerciseSchema.index({ name: 1, userId: 1 }, { unique: true });
ExerciseSchema.index({ bodyPart: 1 });
ExerciseSchema.index({ type: 1 });
ExerciseSchema.index({ isPublic: 1 });
ExerciseSchema.index({ userId: 1 });
ExerciseSchema.index({ createdAt: -1 });

export const ExerciseModel = model<ExerciseDocument>('Exercise', ExerciseSchema);
