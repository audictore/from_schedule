const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
async function main() {
    const r1 = await prisma.materiaEspecialidad.deleteMany({})
    console.log('Borradas:', r1.count, 'asignaciones materia-especialidad')
    const r2 = await prisma.especialidad.deleteMany({})
    console.log('Borradas:', r2.count, 'especialidades')
}
main().catch(console.error).finally(() => prisma.$disconnect())
