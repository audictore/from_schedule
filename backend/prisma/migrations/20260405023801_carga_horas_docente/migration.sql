-- CreateTable
CREATE TABLE "CargaHorasDocente" (
    "id" SERIAL NOT NULL,
    "coordinacionId" INTEGER NOT NULL,
    "docenteId" INTEGER NOT NULL,
    "horasInvestigacion" INTEGER NOT NULL DEFAULT 0,
    "horasGestion" INTEGER NOT NULL DEFAULT 0,
    "horasAsesorias" INTEGER NOT NULL DEFAULT 0,
    "alumnosEstadia" INTEGER NOT NULL DEFAULT 0,
    "horasPreparacion" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CargaHorasDocente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CargaHorasDocente_coordinacionId_docenteId_key" ON "CargaHorasDocente"("coordinacionId", "docenteId");

-- AddForeignKey
ALTER TABLE "CargaHorasDocente" ADD CONSTRAINT "CargaHorasDocente_coordinacionId_fkey" FOREIGN KEY ("coordinacionId") REFERENCES "Coordinacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargaHorasDocente" ADD CONSTRAINT "CargaHorasDocente_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
