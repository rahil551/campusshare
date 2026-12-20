-- CreateEnum
CREATE TYPE "Programme" AS ENUM ('BTECH', 'MTECH', 'PHD');

-- AlterEnum
ALTER TYPE "Visibility" ADD VALUE 'FACULTY';

-- AlterTable
ALTER TABLE "File" ADD COLUMN     "audienceProgrammes" "Programme"[] DEFAULT ARRAY[]::"Programme"[],
ADD COLUMN     "audienceYear" INTEGER;
