-- CreateEnum
CREATE TYPE "Programme" AS ENUM ('BTECH', 'MTECH', 'PHD');

-- CreateEnum
CREATE TYPE "AchievementCategory" AS ENUM ('HACKATHON', 'RESEARCH', 'SPORTS', 'INTERNSHIP', 'PROJECT', 'CULTURAL');

-- CreateEnum
CREATE TYPE "ReactionKind" AS ENUM ('LOVE', 'FIRE', 'STAR', 'CHEER');

-- CreateTable
CREATE TABLE "Profile" (
    "accountId" UUID NOT NULL,
    "collegeId" UUID NOT NULL,
    "displayName" VARCHAR(60) NOT NULL,
    "department" VARCHAR(80) NOT NULL DEFAULT '',
    "branch" VARCHAR(80),
    "programme" "Programme",
    "semester" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("accountId")
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" UUID NOT NULL,
    "collegeId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "category" "AchievementCategory" NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "detail" VARCHAR(1000),
    "achievedOn" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reaction" (
    "achievementId" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "kind" "ReactionKind" NOT NULL,

    CONSTRAINT "Reaction_pkey" PRIMARY KEY ("achievementId","accountId","kind")
);

-- CreateIndex
CREATE INDEX "Profile_collegeId_idx" ON "Profile"("collegeId");

-- CreateIndex
CREATE INDEX "Achievement_collegeId_createdAt_idx" ON "Achievement"("collegeId", "createdAt");

-- AddForeignKey
ALTER TABLE "Achievement" ADD CONSTRAINT "Achievement_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Profile"("accountId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reaction" ADD CONSTRAINT "Reaction_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
