-- Restaurant QR ordering & management: ten new Restaurant* tables.
-- Purely additive: no existing table is altered or dropped (Tenant only gains
-- relation fields in schema.prisma, which add no columns).
-- Generated with `prisma migrate diff`. Apply with `npx prisma migrate deploy`.

-- CreateTable
CREATE TABLE `RestaurantSettings` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
    `taxPercent` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `serviceChargePercent` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `orderingEnabled` BOOLEAN NOT NULL DEFAULT true,
    `requireCustomerPhone` BOOLEAN NOT NULL DEFAULT false,
    `autoAcceptOrders` BOOLEAN NOT NULL DEFAULT false,
    `paymentMethods` JSON NULL,
    `upiId` VARCHAR(120) NULL,
    `upiPayeeName` VARCHAR(120) NULL,
    `googleReviewUrl` VARCHAR(500) NULL,
    `welcomeMessage` TEXT NULL,
    `feedbackEnabled` BOOLEAN NOT NULL DEFAULT true,
    `notifyCustomerWhatsapp` BOOLEAN NOT NULL DEFAULT true,
    `notifyStaffWhatsapp` BOOLEAN NOT NULL DEFAULT false,
    `staffNotifyNumbers` JSON NULL,
    `notificationTemplates` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `RestaurantSettings_tenantId_key`(`tenantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantTable` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `area` VARCHAR(60) NULL,
    `seats` INTEGER NOT NULL DEFAULT 4,
    `qrToken` VARCHAR(40) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'available',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `RestaurantTable_qrToken_key`(`qrToken`),
    INDEX `RestaurantTable_tenantId_isActive_idx`(`tenantId`, `isActive`),
    UNIQUE INDEX `RestaurantTable_tenantId_name_key`(`tenantId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantMenuCategory` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `description` VARCHAR(300) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `RestaurantMenuCategory_tenantId_sortOrder_idx`(`tenantId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantMenuItem` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` TEXT NULL,
    `price` DECIMAL(10, 2) NOT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `dietType` VARCHAR(12) NOT NULL DEFAULT 'veg',
    `isAvailable` BOOLEAN NOT NULL DEFAULT true,
    `isFeatured` BOOLEAN NOT NULL DEFAULT false,
    `prepMinutes` INTEGER NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `RestaurantMenuItem_tenantId_isAvailable_idx`(`tenantId`, `isAvailable`),
    INDEX `RestaurantMenuItem_categoryId_idx`(`categoryId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantOrder` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `orderNumber` INTEGER NOT NULL,
    `tableId` VARCHAR(191) NULL,
    `tableName` VARCHAR(60) NULL,
    `source` VARCHAR(20) NOT NULL DEFAULT 'qr',
    `orderType` VARCHAR(20) NOT NULL DEFAULT 'dine_in',
    `customerName` VARCHAR(120) NULL,
    `customerPhone` VARCHAR(32) NULL,
    `contactId` VARCHAR(191) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'placed',
    `paymentStatus` VARCHAR(20) NOT NULL DEFAULT 'unpaid',
    `subtotal` DECIMAL(10, 2) NOT NULL,
    `taxAmount` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `serviceCharge` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `discount` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `total` DECIMAL(10, 2) NOT NULL,
    `amountPaid` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `notes` TEXT NULL,
    `cancelReason` VARCHAR(300) NULL,
    `trackingToken` VARCHAR(40) NOT NULL,
    `acceptedAt` DATETIME(3) NULL,
    `readyAt` DATETIME(3) NULL,
    `servedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `cancelledAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `RestaurantOrder_trackingToken_key`(`trackingToken`),
    INDEX `RestaurantOrder_tenantId_status_idx`(`tenantId`, `status`),
    INDEX `RestaurantOrder_tenantId_createdAt_idx`(`tenantId`, `createdAt`),
    INDEX `RestaurantOrder_tableId_idx`(`tableId`),
    UNIQUE INDEX `RestaurantOrder_tenantId_orderNumber_key`(`tenantId`, `orderNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantOrderItem` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `menuItemId` VARCHAR(191) NULL,
    `name` VARCHAR(120) NOT NULL,
    `dietType` VARCHAR(12) NULL,
    `unitPrice` DECIMAL(10, 2) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `lineTotal` DECIMAL(10, 2) NOT NULL,
    `notes` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RestaurantOrderItem_tenantId_idx`(`tenantId`),
    INDEX `RestaurantOrderItem_orderId_idx`(`orderId`),
    INDEX `RestaurantOrderItem_menuItemId_idx`(`menuItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantStaffRequest` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `tableId` VARCHAR(191) NULL,
    `tableName` VARCHAR(60) NULL,
    `orderId` VARCHAR(191) NULL,
    `type` VARCHAR(20) NOT NULL,
    `note` VARCHAR(300) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'open',
    `acknowledgedAt` DATETIME(3) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RestaurantStaffRequest_tenantId_status_idx`(`tenantId`, `status`),
    INDEX `RestaurantStaffRequest_tenantId_createdAt_idx`(`tenantId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantPayment` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `method` VARCHAR(20) NOT NULL,
    `reference` VARCHAR(120) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'completed',
    `notes` VARCHAR(300) NULL,
    `receivedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RestaurantPayment_tenantId_createdAt_idx`(`tenantId`, `createdAt`),
    INDEX `RestaurantPayment_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantFeedback` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `tableName` VARCHAR(60) NULL,
    `rating` INTEGER NOT NULL,
    `foodRating` INTEGER NULL,
    `serviceRating` INTEGER NULL,
    `comment` TEXT NULL,
    `customerName` VARCHAR(120) NULL,
    `customerPhone` VARCHAR(32) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `RestaurantFeedback_orderId_key`(`orderId`),
    INDEX `RestaurantFeedback_tenantId_createdAt_idx`(`tenantId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RestaurantNotificationLog` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `event` VARCHAR(40) NOT NULL,
    `recipient` VARCHAR(32) NOT NULL,
    `audience` VARCHAR(20) NOT NULL DEFAULT 'customer',
    `status` VARCHAR(20) NOT NULL,
    `error` VARCHAR(300) NULL,
    `message` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RestaurantNotificationLog_tenantId_createdAt_idx`(`tenantId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `RestaurantSettings` ADD CONSTRAINT `RestaurantSettings_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantTable` ADD CONSTRAINT `RestaurantTable_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantMenuCategory` ADD CONSTRAINT `RestaurantMenuCategory_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantMenuItem` ADD CONSTRAINT `RestaurantMenuItem_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantMenuItem` ADD CONSTRAINT `RestaurantMenuItem_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `RestaurantMenuCategory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantOrder` ADD CONSTRAINT `RestaurantOrder_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantOrder` ADD CONSTRAINT `RestaurantOrder_tableId_fkey` FOREIGN KEY (`tableId`) REFERENCES `RestaurantTable`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantOrderItem` ADD CONSTRAINT `RestaurantOrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `RestaurantOrder`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantOrderItem` ADD CONSTRAINT `RestaurantOrderItem_menuItemId_fkey` FOREIGN KEY (`menuItemId`) REFERENCES `RestaurantMenuItem`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantStaffRequest` ADD CONSTRAINT `RestaurantStaffRequest_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantStaffRequest` ADD CONSTRAINT `RestaurantStaffRequest_tableId_fkey` FOREIGN KEY (`tableId`) REFERENCES `RestaurantTable`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantPayment` ADD CONSTRAINT `RestaurantPayment_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantPayment` ADD CONSTRAINT `RestaurantPayment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `RestaurantOrder`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantFeedback` ADD CONSTRAINT `RestaurantFeedback_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RestaurantNotificationLog` ADD CONSTRAINT `RestaurantNotificationLog_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

