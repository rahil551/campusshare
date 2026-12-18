-- CreateIndex
CREATE INDEX "File_ownerId_createdAt_idx" ON "File"("ownerId", "createdAt");

-- CreateIndex
CREATE INDEX "File_collegeId_visibility_status_createdAt_idx" ON "File"("collegeId", "visibility", "status", "createdAt");
