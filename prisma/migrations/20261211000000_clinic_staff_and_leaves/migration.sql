-- Staff & Doctors: clinic staff logins, and doctor leaves with the appointments they affected.
-- Purely additive: three new tables, nothing altered or dropped.
-- Generated with `prisma migrate diff`. Apply with `node scripts/apply-new-tables.js` (or
-- `npx prisma migrate deploy` where Prisma Migrate is set up).

-- CreateTable
CREATE TABLE `ClinicStaff` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `clinicId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `staffRole` VARCHAR(20) NOT NULL,
    `fullName` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(32) NULL,
    `photoUrl` VARCHAR(500) NULL,
    `employeeCode` VARCHAR(40) NULL,
    `shift` VARCHAR(120) NULL,
    `permissions` JSON NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ClinicStaff_userId_key`(`userId`),
    INDEX `ClinicStaff_tenantId_idx`(`tenantId`),
    INDEX `ClinicStaff_clinicId_idx`(`clinicId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DoctorLeave` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `clinicId` VARCHAR(191) NOT NULL,
    `doctorId` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(20) NOT NULL DEFAULT 'emergency',
    `startDate` DATE NOT NULL,
    `endDate` DATE NOT NULL,
    `reason` VARCHAR(200) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'active',
    `notify` BOOLEAN NOT NULL DEFAULT true,
    `createdBy` VARCHAR(191) NULL,
    `cancelledBy` VARCHAR(191) NULL,
    `cancelledAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DoctorLeave_tenantId_idx`(`tenantId`),
    INDEX `DoctorLeave_clinicId_idx`(`clinicId`),
    INDEX `DoctorLeave_doctorId_status_idx`(`doctorId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DoctorLeaveAppointment` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `leaveId` VARCHAR(191) NOT NULL,
    `appointmentId` VARCHAR(191) NOT NULL,
    `outcome` VARCHAR(20) NOT NULL DEFAULT 'cancelled',
    `leaveNotice` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `leaveError` VARCHAR(500) NULL,
    `leaveNoticeAt` DATETIME(3) NULL,
    `leaveAttempts` INTEGER NOT NULL DEFAULT 0,
    `restoreNotice` VARCHAR(20) NOT NULL DEFAULT 'none',
    `restoreError` VARCHAR(500) NULL,
    `restoreNoticeAt` DATETIME(3) NULL,
    `restoreAttempts` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DoctorLeaveAppointment_tenantId_idx`(`tenantId`),
    INDEX `DoctorLeaveAppointment_appointmentId_idx`(`appointmentId`),
    UNIQUE INDEX `DoctorLeaveAppointment_leaveId_appointmentId_key`(`leaveId`, `appointmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ClinicStaff` ADD CONSTRAINT `ClinicStaff_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClinicStaff` ADD CONSTRAINT `ClinicStaff_clinicId_fkey` FOREIGN KEY (`clinicId`) REFERENCES `Clinic`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClinicStaff` ADD CONSTRAINT `ClinicStaff_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoctorLeave` ADD CONSTRAINT `DoctorLeave_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoctorLeave` ADD CONSTRAINT `DoctorLeave_clinicId_fkey` FOREIGN KEY (`clinicId`) REFERENCES `Clinic`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoctorLeave` ADD CONSTRAINT `DoctorLeave_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoctorLeaveAppointment` ADD CONSTRAINT `DoctorLeaveAppointment_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoctorLeaveAppointment` ADD CONSTRAINT `DoctorLeaveAppointment_leaveId_fkey` FOREIGN KEY (`leaveId`) REFERENCES `DoctorLeave`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoctorLeaveAppointment` ADD CONSTRAINT `DoctorLeaveAppointment_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
