import { connectMongo } from '../src/db.js';
import { ExerciseModel } from '../src/models/Exercise.js';
import { BodyPart, ExerciseType } from 'shared/types.js';

const baseExercises = [
  { name: 'Back Squat', bodyPart: BodyPart.Legs, type: ExerciseType.Compound },
  { name: 'Bench Press', bodyPart: BodyPart.Chest, type: ExerciseType.Compound },
  { name: 'Deadlift', bodyPart: BodyPart.Back, type: ExerciseType.Compound },
  { name: 'Overhead Press', bodyPart: BodyPart.Shoulders, type: ExerciseType.Compound },
];

const seed = async () => {
  await connectMongo();
  for (const exercise of baseExercises) {
    await ExerciseModel.updateOne(
      { name: exercise.name, isPublic: true },
      { $setOnInsert: { ...exercise, isPublic: true } },
      { upsert: true },
    );
  }
  console.log('Seed completed');
  process.exit(0);
};

seed().catch((error) => {
  console.error('Seed failed', error);
  process.exit(1);
});
