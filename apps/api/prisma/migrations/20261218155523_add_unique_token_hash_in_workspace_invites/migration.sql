/*
  Warnings:

  - A unique constraint covering the columns `[tokenHash]` on the table `WorkspaceInvite` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceInvite_tokenHash_key" ON "WorkspaceInvite"("tokenHash");
