-- CreateTable
CREATE TABLE "CoordinacionSalon" (
    "coordinacionId" INTEGER NOT NULL,
    "salonId" INTEGER NOT NULL,

    CONSTRAINT "CoordinacionSalon_pkey" PRIMARY KEY ("coordinacionId","salonId")
);

-- AddForeignKey
ALTER TABLE "CoordinacionSalon" ADD CONSTRAINT "CoordinacionSalon_coordinacionId_fkey" FOREIGN KEY ("coordinacionId") REFERENCES "Coordinacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoordinacionSalon" ADD CONSTRAINT "CoordinacionSalon_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
