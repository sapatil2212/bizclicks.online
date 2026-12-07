-- Follow-up state per consultation: invited on WhatsApp, booked, or closed (with who and when).
-- No row = the follow-up is due. Generated with `prisma migrate diff`. NOT applied: run `npx prisma migrate deploy` after approval.

-- CreateTable
CREATE TABLE `ConsultationFollowUp` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `clinicId` VARCHAR(191) NOT NULL,
    `consultationId` VARCHAR(191) NOT NULL,
    `contactId` VARCHAR(191) NOT NULL,
    `doctorId` VARCHAR(191) NULL,
    `dueDate` DATE NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'due',
    `invitedAt` DATETIME(3) NULL,
    `invitedBy` VARCHAR(191) NULL,
    `inviteChannel` VARCHAR(20) NULL,
    `inviteDate` DATE NULL,
    `inviteExpiresAt` DATETIME(3) NULL,
    `reminderSentAt` DATETIME(3) NULL,
    `appointmentId` VARCHAR(191) NULL,
    `bookedAt` DATETIME(3) NULL,
    `bookedVia` VARCHAR(20) NULL,
    `bookedBy` VARCHAR(191) NULL,
    `closedReason` VARCHAR(40) NULL,
    `closedNote` VARCHAR(500) NULL,
    `closedBy` VARCHAR(191) NULL,
    `closedVia` VARCHAR(20) NULL,
    `closedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ConsultationFollowUp_consultationId_key`(`consultationId`),
    INDEX `ConsultationFollowUp_tenantId_status_idx`(`tenantId`, `status`),
    INDEX `ConsultationFollowUp_contactId_idx`(`contactId`),
    INDEX `ConsultationFollowUp_doctorId_idx`(`doctorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ConsultationFollowUp` ADD CONSTRAINT `ConsultationFollowUp_consultationId_fkey` FOREIGN KEY (`consultationId`) REFERENCES `Consultation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

