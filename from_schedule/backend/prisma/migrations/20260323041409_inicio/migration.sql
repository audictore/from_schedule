-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMIN', 'COORDINADOR');

-- CreateEnum
CREATE TYPE "TipoSalon" AS ENUM ('NORMAL', 'LABORATORIO', 'COMPUTO', 'INNOVACION');

-- CreateEnum
CREATE TYPE "TipoPrograma" AS ENUM ('CARRERA', 'MAESTRIA', 'DOCTORADO');

-- CreateEnum
CREATE TYPE "CicloCuatri" AS ENUM ('BASE', 'TSU', 'FORMACION_FINAL');

-- CreateEnum
CREATE TYPE "TipoDocente" AS ENUM ('PA', 'PTC', 'ADMINISTRATIVO', 'COORDINADOR');

-- CreateEnum
CREATE TYPE "GradoAcademico" AS ENUM ('LICENCIATURA', 'MAESTRIA', 'DOCTORADO');

-- CreateEnum
CREATE TYPE "EstadoPeriodo" AS ENUM ('CONFIGURACION', 'CAPTURA', 'EJECUCION', 'CONFLICTO', 'CERRADO');

-- CreateEnum
CREATE TYPE "EstadoCoordinacion" AS ENUM ('ABIERTO', 'CERRADO', 'REAPERTURA_SOLICITADA');

-- CreateEnum
CREATE TYPE "Turno" AS ENUM ('MATUTINO', 'VESPERTINO');

-- CreateEnum
CREATE TYPE "EstadoCarga" AS ENUM ('PROPUESTO', 'APROBADO', 'MODIFICADO');

-- CreateEnum
CREATE TYPE "Dia" AS ENUM ('LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Edificio" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Edificio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Salon" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoSalon" NOT NULL,
    "capacidad" INTEGER NOT NULL,
    "edificioId" INTEGER NOT NULL,

    CONSTRAINT "Salon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Programa" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoPrograma" NOT NULL,

    CONSTRAINT "Programa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cuatrimestre" (
    "id" SERIAL NOT NULL,
    "numero" INTEGER NOT NULL,
    "ciclo" "CicloCuatri" NOT NULL,
    "tsu" TEXT,
    "programaId" INTEGER NOT NULL,

    CONSTRAINT "Cuatrimestre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Materia" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "horasSemanales" INTEGER NOT NULL,
    "tipoSalonRequerido" "TipoSalon",
    "esTutoria" BOOLEAN NOT NULL DEFAULT false,
    "esIngles" BOOLEAN NOT NULL DEFAULT false,
    "tsu" TEXT,
    "cuatrimestreId" INTEGER NOT NULL,

    CONSTRAINT "Materia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalonMateria" (
    "salonId" INTEGER NOT NULL,
    "materiaId" INTEGER NOT NULL,

    CONSTRAINT "SalonMateria_pkey" PRIMARY KEY ("salonId","materiaId")
);

-- CreateTable
CREATE TABLE "Docente" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT,
    "tipo" "TipoDocente" NOT NULL,
    "sindicalizado" BOOLEAN NOT NULL DEFAULT false,
    "horasMinSindicato" INTEGER,
    "gradoAcademico" "GradoAcademico" NOT NULL,
    "especialidad" TEXT,

    CONSTRAINT "Docente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocenteMateria" (
    "docenteId" INTEGER NOT NULL,
    "materiaId" INTEGER NOT NULL,

    CONSTRAINT "DocenteMateria_pkey" PRIMARY KEY ("docenteId","materiaId")
);

-- CreateTable
CREATE TABLE "Periodo" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "fechaInicio" TIMESTAMP(3) NOT NULL,
    "fechaFin" TIMESTAMP(3) NOT NULL,
    "estado" "EstadoPeriodo" NOT NULL DEFAULT 'CONFIGURACION',

    CONSTRAINT "Periodo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Coordinacion" (
    "id" SERIAL NOT NULL,
    "periodoId" INTEGER NOT NULL,
    "programaId" INTEGER NOT NULL,
    "coordinadorId" INTEGER NOT NULL,
    "estado" "EstadoCoordinacion" NOT NULL DEFAULT 'ABIERTO',

    CONSTRAINT "Coordinacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoordinacionDocente" (
    "coordinacionId" INTEGER NOT NULL,
    "docenteId" INTEGER NOT NULL,
    "disponibilidad" JSONB,

    CONSTRAINT "CoordinacionDocente_pkey" PRIMARY KEY ("coordinacionId","docenteId")
);

-- CreateTable
CREATE TABLE "Grupo" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "turno" "Turno" NOT NULL,
    "cantidadAlumnos" INTEGER NOT NULL,
    "cuatrimestreId" INTEGER NOT NULL,
    "coordinacionId" INTEGER NOT NULL,

    CONSTRAINT "Grupo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CargaAcademica" (
    "id" SERIAL NOT NULL,
    "coordinacionId" INTEGER NOT NULL,
    "docenteId" INTEGER NOT NULL,
    "materiaId" INTEGER NOT NULL,
    "grupoId" INTEGER NOT NULL,
    "estado" "EstadoCarga" NOT NULL DEFAULT 'PROPUESTO',

    CONSTRAINT "CargaAcademica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioGrupo" (
    "id" SERIAL NOT NULL,
    "grupoId" INTEGER NOT NULL,
    "materiaId" INTEGER NOT NULL,
    "salonId" INTEGER NOT NULL,
    "dia" "Dia" NOT NULL,
    "horaInicio" INTEGER NOT NULL,
    "horaFin" INTEGER NOT NULL,

    CONSTRAINT "HorarioGrupo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Docente_email_key" ON "Docente"("email");

-- AddForeignKey
ALTER TABLE "Salon" ADD CONSTRAINT "Salon_edificioId_fkey" FOREIGN KEY ("edificioId") REFERENCES "Edificio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cuatrimestre" ADD CONSTRAINT "Cuatrimestre_programaId_fkey" FOREIGN KEY ("programaId") REFERENCES "Programa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Materia" ADD CONSTRAINT "Materia_cuatrimestreId_fkey" FOREIGN KEY ("cuatrimestreId") REFERENCES "Cuatrimestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalonMateria" ADD CONSTRAINT "SalonMateria_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalonMateria" ADD CONSTRAINT "SalonMateria_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocenteMateria" ADD CONSTRAINT "DocenteMateria_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocenteMateria" ADD CONSTRAINT "DocenteMateria_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coordinacion" ADD CONSTRAINT "Coordinacion_periodoId_fkey" FOREIGN KEY ("periodoId") REFERENCES "Periodo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coordinacion" ADD CONSTRAINT "Coordinacion_programaId_fkey" FOREIGN KEY ("programaId") REFERENCES "Programa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coordinacion" ADD CONSTRAINT "Coordinacion_coordinadorId_fkey" FOREIGN KEY ("coordinadorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoordinacionDocente" ADD CONSTRAINT "CoordinacionDocente_coordinacionId_fkey" FOREIGN KEY ("coordinacionId") REFERENCES "Coordinacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoordinacionDocente" ADD CONSTRAINT "CoordinacionDocente_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grupo" ADD CONSTRAINT "Grupo_cuatrimestreId_fkey" FOREIGN KEY ("cuatrimestreId") REFERENCES "Cuatrimestre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grupo" ADD CONSTRAINT "Grupo_coordinacionId_fkey" FOREIGN KEY ("coordinacionId") REFERENCES "Coordinacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargaAcademica" ADD CONSTRAINT "CargaAcademica_coordinacionId_fkey" FOREIGN KEY ("coordinacionId") REFERENCES "Coordinacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargaAcademica" ADD CONSTRAINT "CargaAcademica_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargaAcademica" ADD CONSTRAINT "CargaAcademica_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargaAcademica" ADD CONSTRAINT "CargaAcademica_grupoId_fkey" FOREIGN KEY ("grupoId") REFERENCES "Grupo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioGrupo" ADD CONSTRAINT "HorarioGrupo_grupoId_fkey" FOREIGN KEY ("grupoId") REFERENCES "Grupo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioGrupo" ADD CONSTRAINT "HorarioGrupo_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioGrupo" ADD CONSTRAINT "HorarioGrupo_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
