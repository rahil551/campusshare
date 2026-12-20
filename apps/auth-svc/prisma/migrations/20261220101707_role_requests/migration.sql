-- CreateEnum
CREATE TYPE "RoleRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "RoleRequest" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "collegeId" UUID NOT NULL,
    "designation" VARCHAR(80) NOT NULL,
    "department" VARCHAR(80) NOT NULL,
    "idImage" BYTEA,
    "idImageType" TEXT,
    "status" "RoleRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" UUID,
    "reviewNote" VARCHAR(300),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "RoleRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RoleRequest_collegeId_status_createdAt_idx" ON "RoleRequest"("collegeId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "RoleRequest_accountId_idx" ON "RoleRequest"("accountId");

-- AddForeignKey
ALTER TABLE "RoleRequest" ADD CONSTRAINT "RoleRequest_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
