-- CreateEnum
CREATE TYPE "ThreadKind" AS ENUM ('DISCUSSION', 'ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "EventKind" AS ENUM ('OFFICIAL', 'PERSONAL');

-- CreateTable
CREATE TABLE "Thread" (
    "id" UUID NOT NULL,
    "collegeId" UUID NOT NULL,
    "kind" "ThreadKind" NOT NULL,
    "courseCode" VARCHAR(20),
    "title" VARCHAR(150) NOT NULL,
    "body" VARCHAR(5000) NOT NULL,
    "authorId" UUID NOT NULL,
    "authorRole" VARCHAR(10) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Thread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reply" (
    "id" UUID NOT NULL,
    "threadId" UUID NOT NULL,
    "body" VARCHAR(3000) NOT NULL,
    "authorId" UUID NOT NULL,
    "authorRole" VARCHAR(10) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editedAt" TIMESTAMP(3),

    CONSTRAINT "Reply_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" UUID NOT NULL,
    "collegeId" UUID NOT NULL,
    "kind" "EventKind" NOT NULL,
    "ownerId" UUID NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" VARCHAR(2000),
    "location" VARCHAR(150),
    "courseCode" VARCHAR(20),
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "remindedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Thread_collegeId_kind_lastActivityAt_idx" ON "Thread"("collegeId", "kind", "lastActivityAt");

-- CreateIndex
CREATE INDEX "Reply_threadId_createdAt_idx" ON "Reply"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "Event_collegeId_startsAt_idx" ON "Event"("collegeId", "startsAt");

-- CreateIndex
CREATE INDEX "Event_ownerId_startsAt_idx" ON "Event"("ownerId", "startsAt");

-- AddForeignKey
ALTER TABLE "Reply" ADD CONSTRAINT "Reply_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "Thread"("id") ON DELETE CASCADE ON UPDATE CASCADE;
