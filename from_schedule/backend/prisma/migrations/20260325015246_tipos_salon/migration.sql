/*
  Warnings:

  - The values [LABORATORIO,COMPUTO,INNOVACION] on the enum `TipoSalon` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "TipoSalon_new" AS ENUM ('NORMAL', 'MULTIMEDIA', 'MULTIUSOS');
ALTER TABLE "Salon" ALTER COLUMN "tipo" TYPE "TipoSalon_new" USING ("tipo"::text::"TipoSalon_new");
ALTER TABLE "Materia" ALTER COLUMN "tipoSalonRequerido" TYPE "TipoSalon_new" USING ("tipoSalonRequerido"::text::"TipoSalon_new");
ALTER TYPE "TipoSalon" RENAME TO "TipoSalon_old";
ALTER TYPE "TipoSalon_new" RENAME TO "TipoSalon";
DROP TYPE "TipoSalon_old";
COMMIT;
