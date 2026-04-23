-- CreateTable
CREATE TABLE "Especialidad" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Especialidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocenteEspecialidad" (
    "docenteId" INTEGER NOT NULL,
    "especialidadId" INTEGER NOT NULL,

    CONSTRAINT "DocenteEspecialidad_pkey" PRIMARY KEY ("docenteId","especialidadId")
);

-- CreateTable
CREATE TABLE "MateriaEspecialidad" (
    "materiaId" INTEGER NOT NULL,
    "especialidadId" INTEGER NOT NULL,
    "prioridad" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "MateriaEspecialidad_pkey" PRIMARY KEY ("materiaId","especialidadId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Especialidad_nombre_key" ON "Especialidad"("nombre");

-- AddForeignKey
ALTER TABLE "DocenteEspecialidad" ADD CONSTRAINT "DocenteEspecialidad_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocenteEspecialidad" ADD CONSTRAINT "DocenteEspecialidad_especialidadId_fkey" FOREIGN KEY ("especialidadId") REFERENCES "Especialidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MateriaEspecialidad" ADD CONSTRAINT "MateriaEspecialidad_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MateriaEspecialidad" ADD CONSTRAINT "MateriaEspecialidad_especialidadId_fkey" FOREIGN KEY ("especialidadId") REFERENCES "Especialidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
