import { Schema, model, type Document } from 'mongoose';

interface SetEntrySchema {
  weight: number | null;
  reps: number;
  repsMax?: number;
  rpe?: number | null;
  warmup?: boolean;
  isBodyweight?: boolean;
  note?: string;
}

export interface WorkoutItemDocument {
  exerciseId: string;
  exerciseName: string;
  notes?: string;
  sets: SetEntrySchema[];
  volume?: number;
  estimated1RM?: number;
}

export interface WorkoutDocument extends Document {
  userId: string;
  date: string;
  status: 'draft' | 'done';
  items: WorkoutItemDocument[];
  createdAt: Date;
  updatedAt: Date;
}

const SetSchema = new Schema<SetEntrySchema>(
  {
    weight: Number,
    reps: { type: Number, required: true },
    repsMax: Number,
    rpe: Number,
    warmup: { type: Boolean, default: false },
    isBodyweight: { type: Boolean, default: false },
    note: String,
  },
  { _id: false },
);

const WorkoutItemSchema = new Schema<WorkoutItemDocument>(
  {
    exerciseId: { type: String, required: true },
    exerciseName: { type: String, required: true },
    notes: String,
    sets: { type: [SetSchema], default: [] },
    volume: Number,
    estimated1RM: Number,
  },
  { _id: false },
);

const WorkoutSchema = new Schema<WorkoutDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    status: { type: String, enum: ['draft', 'done'], default: 'draft' },
    items: { type: [WorkoutItemSchema], default: [] },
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

WorkoutSchema.index({ userId: 1, date: 1 }, { unique: true });
WorkoutSchema.index({ userId: 1, createdAt: -1 });
WorkoutSchema.index({ date: -1 });
WorkoutSchema.index({ status: 1 });
WorkoutSchema.index({ 'items.exerciseId': 1 });

export const WorkoutModel = model<WorkoutDocument>('Workout', WorkoutSchema);
