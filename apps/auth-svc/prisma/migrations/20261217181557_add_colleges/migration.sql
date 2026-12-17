/*
  Warnings:

  - Added the required column `collegeId` to the `Account` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "collegeId" UUID NOT NULL;

-- CreateTable
CREATE TABLE "College" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "College_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "College_slug_key" ON "College"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "College_domain_key" ON "College"("domain");

-- CreateIndex
CREATE INDEX "Account_collegeId_idx" ON "Account"("collegeId");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_collegeId_fkey" FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Allowed colleges (seed data)
INSERT INTO "College" ("id", "slug", "name", "domain")
VALUES
  (gen_random_uuid(), 'nitm', 'NIT Meghalaya', 'nitm.ac.in'),
  (gen_random_uuid(), 'example', 'Example College (test only)', 'example.edu');
