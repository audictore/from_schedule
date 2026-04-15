// seed-disponibilidades-test.js
// Asigna disponibilidades a los docentes de la coordinación de prueba IDS.
// Ejecutar: node prisma/seed-disponibilidades-test.js

const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// Formato: { lunes: "HH-HH", ... }  |  "-" = no disponible
// Soporta bloques discontinuos: "7-10 12-14"
const DISPONIBILIDADES = [
    // ── PA Matutinos ────────────────────────────────────────────────────
    {
        email: 'c.mendoza.test@uni.edu',
        nota:  'PA matutino completo · ~35h',
        disp:  { lunes:'7-14', martes:'7-14', miercoles:'7-14', jueves:'7-14', viernes:'7-14', sabado:'-' },
    },
    {
        email: 'l.sanchez.test@uni.edu',
        nota:  'PA matutino L-J · ~24h',
        disp:  { lunes:'7-13', martes:'7-13', miercoles:'7-13', jueves:'7-13', viernes:'-', sabado:'-' },
    },
    {
        email: 'r.vega.test@uni.edu',
        nota:  'PA matutino Ma-V · ~20h',
        disp:  { lunes:'-', martes:'9-14', miercoles:'9-14', jueves:'9-14', viernes:'9-14', sabado:'-' },
    },
    {
        email: 'a.flores.test@uni.edu',
        nota:  'PA matutino L-Mi-V · ~18h',
        disp:  { lunes:'7-13', martes:'-', miercoles:'7-13', jueves:'-', viernes:'7-13', sabado:'-' },
    },
    {
        email: 's.luna.test@uni.edu',
        nota:  'PA matutino Mi-J-V · ~15h',
        disp:  { lunes:'-', martes:'-', miercoles:'9-14', jueves:'9-14', viernes:'9-14', sabado:'-' },
    },

    // ── PA Vespertinos ──────────────────────────────────────────────────
    {
        email: 'd.martinez.test@uni.edu',
        nota:  'PA vespertino L-J · ~24h',
        disp:  { lunes:'14-20', martes:'14-20', miercoles:'14-20', jueves:'14-20', viernes:'-', sabado:'-' },
    },
    {
        email: 'p.garcia.test@uni.edu',
        nota:  'PA vespertino Ma-J · ~18h',
        disp:  { lunes:'-', martes:'14-20', miercoles:'14-20', jueves:'14-20', viernes:'-', sabado:'-' },
    },
    {
        email: 'm.torres.test@uni.edu',
        nota:  'PA vespertino completo · ~35h',
        disp:  { lunes:'14-21', martes:'14-21', miercoles:'14-21', jueves:'14-21', viernes:'14-21', sabado:'-' },
    },

    // ── PTC (tiempo completo) ───────────────────────────────────────────
    {
        email: 'a.reyes.test@uni.edu',
        nota:  'PTC jornada completa · ~40h',
        disp:  { lunes:'9-17', martes:'9-17', miercoles:'9-17', jueves:'9-17', viernes:'9-17', sabado:'-' },
    },
    {
        email: 'c.ortiz.test@uni.edu',
        nota:  'PTC jornada completa · ~40h',
        disp:  { lunes:'9-17', martes:'9-17', miercoles:'9-17', jueves:'9-17', viernes:'9-17', sabado:'-' },
    },
    {
        email: 'j.ramirez.test@uni.edu',
        nota:  'COORDINADOR jornada completa · ~40h',
        disp:  { lunes:'9-17', martes:'9-17', miercoles:'9-17', jueves:'9-17', viernes:'9-17', sabado:'-' },
    },

    // ── Inglés (disponibilidad justa por bloque) ────────────────────────
    {
        email: 'e.vidal.test@uni.edu',
        nota:  'Inglés I matutino · ~20h',
        disp:  { lunes:'7-11', martes:'7-11', miercoles:'7-11', jueves:'7-11', viernes:'7-11', sabado:'-' },
    },
    {
        email: 'l.herrera.test@uni.edu',
        nota:  'Inglés I vespertino · ~20h',
        disp:  { lunes:'14-18', martes:'14-18', miercoles:'14-18', jueves:'14-18', viernes:'14-18', sabado:'-' },
    },
    {
        email: 'm.rios.test@uni.edu',
        nota:  'Inglés IV (2 grupos) · ~20h',
        disp:  { lunes:'8-12', martes:'8-12', miercoles:'8-12', jueves:'8-12', viernes:'8-12', sabado:'-' },
    },
    {
        email: 'c.mora.test@uni.edu',
        nota:  'Inglés VII · ~15h',
        disp:  { lunes:'9-12', martes:'9-12', miercoles:'9-12', jueves:'9-12', viernes:'9-12', sabado:'-' },
    },
]

// Calcula el total de horas disponibles de un objeto disp
function calcularHoras(disp) {
    let total = 0
    for (const val of Object.values(disp)) {
        if (!val || val === '-') continue
        val.split(' ').forEach(rango => {
            const [ini, fin] = rango.split('-').map(Number)
            if (!isNaN(ini) && !isNaN(fin)) total += fin - ini
        })
    }
    return total
}

async function main() {
    const NOMBRE_PROGRAMA = 'Ing. en Desarrollo de Software (TEST)'

    const programa = await prisma.programa.findFirst({ where: { nombre: NOMBRE_PROGRAMA } })
    if (!programa) {
        console.error(`❌ No se encontró el programa "${NOMBRE_PROGRAMA}"`)
        process.exit(1)
    }

    const coordinacion = await prisma.coordinacion.findFirst({
        where: { programaId: programa.id }
    })
    if (!coordinacion) {
        console.error('❌ No se encontró coordinación para el programa de prueba.')
        process.exit(1)
    }
    console.log(`✔ Coordinación ID: ${coordinacion.id}\n`)

    let ok = 0, errores = 0

    for (const { email, nota, disp } of DISPONIBILIDADES) {
        const docente = await prisma.docente.findUnique({ where: { email } })
        if (!docente) {
            console.log(`⚠️  Docente no encontrado: ${email}`)
            errores++
            continue
        }

        // Verificar que esté en la coordinación
        const rel = await prisma.coordinacionDocente.findUnique({
            where: { coordinacionId_docenteId: { coordinacionId: coordinacion.id, docenteId: docente.id } }
        })
        if (!rel) {
            console.log(`⚠️  ${docente.nombre} no está en la coordinación de prueba`)
            errores++
            continue
        }

        await prisma.coordinacionDocente.update({
            where: { coordinacionId_docenteId: { coordinacionId: coordinacion.id, docenteId: docente.id } },
            data:  { disponibilidad: disp }
        })

        const horas = calcularHoras(disp)
        const dias = Object.entries(disp)
            .filter(([, v]) => v && v !== '-')
            .map(([d]) => d.slice(0, 2).toUpperCase())
            .join(' ')

        console.log(`✅ ${docente.nombre.padEnd(30)} ${String(horas).padStart(2)}h  [${dias}]  — ${nota}`)
        ok++
    }

    console.log(`\n✔ ${ok} docentes con disponibilidad asignada`)
    if (errores > 0) console.log(`⚠️  ${errores} con errores`)
    console.log('\n✅ Listo. Ya puedes generar los horarios.')
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
