-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('NOTES', 'PAST_PAPER');

-- AlterTable
ALTER TABLE "File" ADD COLUMN     "type" "FileType" NOT NULL DEFAULT 'NOTES';

-- CreateTable
CREATE TABLE "Download" (
    "fileId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "downloadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Download_pkey" PRIMARY KEY ("fileId","userId")
);

-- CreateIndex
CREATE INDEX "Download_downloadedAt_idx" ON "Download"("downloadedAt");

-- AddForeignKey
ALTER TABLE "Download" ADD CONSTRAINT "Download_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "File"("id") ON DELETE CASCADE ON UPDATE CASCADE;
