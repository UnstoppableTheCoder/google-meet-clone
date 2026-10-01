/*
  Warnings:

  - You are about to drop the column `clientMessageId` on the `ChatMessage` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "ChatMessage_clientMessageId_key";

-- AlterTable
ALTER TABLE "ChatMessage" DROP COLUMN "clientMessageId";
