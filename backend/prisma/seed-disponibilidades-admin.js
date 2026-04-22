// seed-disponibilidades-admin.js
// Importa disponibilidades desde "Disponibilidades de horarios (1).xlsx"
// al programa "Licenciatura en Administracion" del periodo activo.
// Ejecutar: node prisma/seed-disponibilidades-admin.js

const { PrismaClient } = require('@prisma/client')
const fs   = require('fs')
const path = require('path')
const prisma = new PrismaClient()

const NOMBRE_PROGRAMA = 'Licenciatura en Administracion'

async function main() {
    const jsonPath = path.join(__dirname, '_disp-new.json')
    if (!fs.existsSync(jsonPath)) {
        console.error('❌ No existe _disp-new.json. Corre primero el extractor.')
        process.exit(1)
    }
    const DISPONIBILIDADES = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
    console.log(`📖 ${Object.keys(DISPONIBILIDADES).length} docentes en archivo`)

    // 1. Coordinación(es) de Administración
    const programa = await prisma.programa.findFirst({ where: { nombre: NOMBRE_PROGRAMA } })
    if (!programa) { console.error(`❌ Programa "${NOMBRE_PROGRAMA}" no existe`); process.exit(1) }

    const coordinaciones = await prisma.coordinacion.findMany({
        where:   { programaId: programa.id },
        include: { periodo: true }
    })
    if (!coordinaciones.length) { console.error('❌ Sin coordinaciones'); process.exit(1) }
    console.log(`🎯 ${coordinaciones.length} coordinación(es) de ${NOMBRE_PROGRAMA}`)

    // 2. Actualizar CoordinacionDocente.disponibilidad por cada (coord, docente)
    let actualizados = 0, noEncontrados = [], sinRelacion = []
    for (const [nombreDocente, disp] of Object.entries(DISPONIBILIDADES)) {
        const docente = await prisma.docente.findFirst({ where: { nombre: nombreDocente } })
        if (!docente) { noEncontrados.push(nombreDocente); continue }

        for (const coord of coordinaciones) {
            const rel = await prisma.coordinacionDocente.findUnique({
                where: { coordinacionId_docenteId: { coordinacionId: coord.id, docenteId: docente.id } }
            })
            if (!rel) { sinRelacion.push(`${nombreDocente} ↛ ${coord.periodo.nombre}`); continue }

            await prisma.coordinacionDocente.update({
                where: { coordinacionId_docenteId: { coordinacionId: coord.id, docenteId: docente.id } },
                data:  { disponibilidad: disp }
            })
            actualizados++
        }
    }

    console.log(`✅ ${actualizados} disponibilidad(es) actualizada(s)`)
    if (noEncontrados.length) console.log(`⚠ Docentes no encontrados en BD:`, noEncontrados)
    if (sinRelacion.length) console.log(`⚠ Sin relación coord-docente:`, sinRelacion.slice(0, 5), sinRelacion.length > 5 ? `...+${sinRelacion.length-5}` : '')

    await prisma.$disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
