-- AlterTable
ALTER TABLE "WorkoutLog" ADD COLUMN     "exerciseEntries" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "WorkoutType" ADD COLUMN     "exerciseTemplates" JSONB NOT NULL DEFAULT '[]';
