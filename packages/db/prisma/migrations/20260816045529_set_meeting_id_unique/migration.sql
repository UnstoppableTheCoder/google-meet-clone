/*
  Warnings:

  - A unique constraint covering the columns `[meetingId]` on the table `Meeting` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Meeting_meetingId_key" ON "Meeting"("meetingId");
