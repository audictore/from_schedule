-- CreateTable
CREATE TABLE "ProgramaTSU" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "programaId" INTEGER NOT NULL,

    CONSTRAINT "ProgramaTSU_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ProgramaTSU" ADD CONSTRAINT "ProgramaTSU_programaId_fkey" FOREIGN KEY ("programaId") REFERENCES "Programa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
