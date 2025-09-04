-- CreateTable
CREATE TABLE `BatallaBiblica` (
    `id` VARCHAR(191) NOT NULL,
    `pregunta` VARCHAR(191) NOT NULL,
    `respuesta` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BatallaPregunta` (
    `id` VARCHAR(191) NOT NULL,
    `enunciado` VARCHAR(191) NOT NULL,
    `dificultad` ENUM('FACIL', 'MEDIA', 'DIFICIL') NOT NULL,
    `categoria` VARCHAR(191) NULL,
    `libro` VARCHAR(191) NULL,
    `capitulo` INTEGER NULL,
    `versoInicio` INTEGER NULL,
    `versoFin` INTEGER NULL,
    `explicacion` VARCHAR(191) NULL,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BatallaPregunta_enunciado_dificultad_key`(`enunciado`, `dificultad`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BatallaOpcion` (
    `id` VARCHAR(191) NOT NULL,
    `preguntaId` VARCHAR(191) NOT NULL,
    `texto` VARCHAR(191) NOT NULL,
    `esCorrecta` BOOLEAN NOT NULL DEFAULT false,
    `orden` INTEGER NULL,

    UNIQUE INDEX `BatallaOpcion_preguntaId_texto_key`(`preguntaId`, `texto`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BatallaOpcion` ADD CONSTRAINT `BatallaOpcion_preguntaId_fkey` FOREIGN KEY (`preguntaId`) REFERENCES `BatallaPregunta`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
