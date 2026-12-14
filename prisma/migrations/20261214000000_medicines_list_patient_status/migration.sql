-- Medicines list (MedicineCatalog: linked conditions, vendor, default dose, notes, source)
-- and a manual patient status (PatientProfile.status, null = automatic).
-- Purely additive: new nullable/defaulted columns, nothing altered or dropped.
-- Generated with `prisma migrate diff`. Apply with `npx prisma migrate deploy`.

-- AlterTable
ALTER TABLE `PatientProfile` ADD COLUMN `status` VARCHAR(20) NULL;

-- AlterTable
ALTER TABLE `MedicineCatalog` ADD COLUMN `conditions` JSON NULL,
    ADD COLUMN `createdBy` VARCHAR(191) NULL,
    ADD COLUMN `defaultDosage` VARCHAR(60) NULL,
    ADD COLUMN `defaultDuration` VARCHAR(60) NULL,
    ADD COLUMN `defaultFrequency` VARCHAR(60) NULL,
    ADD COLUMN `notes` TEXT NULL,
    ADD COLUMN `source` VARCHAR(20) NOT NULL DEFAULT 'manual',
    ADD COLUMN `vendor` VARCHAR(160) NULL;

