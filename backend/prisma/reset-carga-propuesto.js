// reset-carga-propuesto.js
// Resetea TODOS los registros de CargaAcademica a estado PROPUESTO
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const { count } = await prisma.cargaAcademica.updateMany({
        where:  { estado: { not: 'PROPUESTO' } },
        data:   { estado: 'PROPUESTO' }
    })
    console.log(`✅ ${count} registros actualizados a PROPUESTO.`)
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
