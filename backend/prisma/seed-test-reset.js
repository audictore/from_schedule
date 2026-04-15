// seed-test-reset.js — Elimina los datos de prueba IDS para poder re-ejecutar seed-test.js
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const prog = await prisma.programa.findFirst({ where: { nombre: 'Ing. en Desarrollo de Software (TEST)' } })
    if (!prog) { console.log('No hay datos de prueba que eliminar.'); return }

    const coords = await prisma.coordinacion.findMany({ where: { programaId: prog.id } })
    const coordIds = coords.map(c => c.id)

    await prisma.cargaAcademica.deleteMany({ where: { coordinacionId: { in: coordIds } } })
    await prisma.cargaHorasDocente.deleteMany({ where: { coordinacionId: { in: coordIds } } })
    await prisma.coordinacionSalon.deleteMany({ where: { coordinacionId: { in: coordIds } } })
    await prisma.coordinacionDocente.deleteMany({ where: { coordinacionId: { in: coordIds } } })
    await prisma.horarioGrupo.deleteMany({ where: { grupo: { coordinacionId: { in: coordIds } } } })
    await prisma.grupo.deleteMany({ where: { coordinacionId: { in: coordIds } } })
    await prisma.coordinacion.deleteMany({ where: { id: { in: coordIds } } })

    const cuatris = await prisma.cuatrimestre.findMany({ where: { programaId: prog.id } })
    const cuatriIds = cuatris.map(c => c.id)
    const materias = await prisma.materia.findMany({ where: { cuatrimestreId: { in: cuatriIds } } })
    const materiaIds = materias.map(m => m.id)
    await prisma.docenteMateria.deleteMany({ where: { materiaId: { in: materiaIds } } })
    await prisma.materiaEspecialidad.deleteMany({ where: { materiaId: { in: materiaIds } } })
    await prisma.salonMateria.deleteMany({ where: { materiaId: { in: materiaIds } } })
    await prisma.materia.deleteMany({ where: { cuatrimestreId: { in: cuatriIds } } })
    await prisma.cuatrimestre.deleteMany({ where: { programaId: prog.id } })
    await prisma.programaTSU.deleteMany({ where: { programaId: prog.id } })
    await prisma.programa.delete({ where: { id: prog.id } })

    await prisma.periodo.deleteMany({ where: { nombre: 'Prueba Algoritmo IDS 2026' } })

    const emails = ['c.mendoza.test@uni.edu','l.sanchez.test@uni.edu','r.vega.test@uni.edu',
        'a.flores.test@uni.edu','s.luna.test@uni.edu','d.martinez.test@uni.edu',
        'p.garcia.test@uni.edu','m.torres.test@uni.edu','a.reyes.test@uni.edu',
        'c.ortiz.test@uni.edu','j.ramirez.test@uni.edu','e.vidal.test@uni.edu',
        'l.herrera.test@uni.edu','m.rios.test@uni.edu','c.mora.test@uni.edu']
    const testDocentes = await prisma.docente.findMany({ where: { email: { in: emails } } })
    const testDocenteIds = testDocentes.map(d => d.id)
    await prisma.docenteEspecialidad.deleteMany({ where: { docenteId: { in: testDocenteIds } } })
    await prisma.docenteMateria.deleteMany({ where: { docenteId: { in: testDocenteIds } } })
    await prisma.docente.deleteMany({ where: { email: { in: emails } } })

    const edif = await prisma.edificio.findFirst({ where: { nombre: 'Edificio IDS (TEST)' } })
    if (edif) {
        await prisma.salon.deleteMany({ where: { edificioId: edif.id } })
        await prisma.edificio.delete({ where: { id: edif.id } })
    }

    console.log('✅ Datos de prueba eliminados. Ya puedes ejecutar seed-test.js de nuevo.')
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
