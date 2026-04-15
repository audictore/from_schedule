// seed-perfiles-test.js
// Asigna DocenteMateria y DocenteEspecialidad a los docentes
// de la coordinación de prueba "Ing. en Desarrollo de Software (TEST)"
// Ejecutar: node prisma/seed-perfiles-test.js

const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// Mapa: email → materias que puede impartir (por nombre, sin tutorías ni inglés)
const PERFILES = [
    {
        email:    'c.mendoza.test@uni.edu',
        materias: ['FUNDAMENTOS DE PROGRAMACION', 'SERVICIOS WEB Y APIS',
                   'DESARROLLO WEB FRONTEND', 'CLOUD COMPUTING'],
    },
    {
        email:    'l.sanchez.test@uni.edu',
        materias: ['MATEMATICAS DISCRETAS', 'INTELIGENCIA ARTIFICIAL'],
    },
    {
        email:    'r.vega.test@uni.edu',
        materias: ['SISTEMAS OPERATIVOS', 'REDES DE COMPUTADORAS', 'APLICACIONES MOVILES'],
    },
    {
        email:    'a.flores.test@uni.edu',
        materias: ['BASES DE DATOS I', 'BASE DE DATOS AVANZADA'],
    },
    {
        email:    's.luna.test@uni.edu',
        materias: ['SEGURIDAD INFORMATICA', 'FRAMEWORKS JAVASCRIPT'],
    },
    {
        email:    'd.martinez.test@uni.edu',
        materias: ['FUNDAMENTOS DE PROGRAMACION', 'PROGRAMACION ORIENTADA A OBJETOS'],
    },
    {
        email:    'p.garcia.test@uni.edu',
        materias: ['BASES DE DATOS I', 'BASE DE DATOS AVANZADA'],
    },
    {
        email:    'm.torres.test@uni.edu',
        materias: ['SISTEMAS OPERATIVOS', 'REDES DE COMPUTADORAS', 'SEGURIDAD INFORMATICA'],
    },
    {
        email:    'a.reyes.test@uni.edu',
        materias: ['ALGEBRA LINEAL', 'PROGRAMACION ORIENTADA A OBJETOS',
                   'ARQUITECTURA DE SOFTWARE', 'PROYECTO INTEGRADOR',
                   'FUNDAMENTOS DE PROGRAMACION'],
    },
    {
        email:    'c.ortiz.test@uni.edu',
        materias: ['MATEMATICAS DISCRETAS', 'ALGEBRA LINEAL', 'DISENO UX/UI',
                   'ARQUITECTURA DE SOFTWARE', 'TECNOLOGIAS DE INFORMACION'],
    },
    {
        email:    'j.ramirez.test@uni.edu',
        materias: ['GESTION DE TI', 'CLOUD COMPUTING', 'INTELIGENCIA ARTIFICIAL'],
    },
    // Inglés — solo sus materias de inglés (esIngles: true)
    {
        email:    'e.vidal.test@uni.edu',
        materias: ['INGLES I'],
    },
    {
        email:    'l.herrera.test@uni.edu',
        materias: ['INGLES I'],
    },
    {
        email:    'm.rios.test@uni.edu',
        materias: ['INGLES IV'],
    },
    {
        email:    'c.mora.test@uni.edu',
        materias: ['INGLES VII', 'Inglés VII'],
    },
]

async function main() {
    const NOMBRE_PROGRAMA = 'Ing. en Desarrollo de Software (TEST)'

    const programa = await prisma.programa.findFirst({ where: { nombre: NOMBRE_PROGRAMA } })
    if (!programa) {
        console.error(`❌ No se encontró el programa "${NOMBRE_PROGRAMA}"`)
        process.exit(1)
    }

    // Cargar todas las materias del programa de una vez
    const todasMaterias = await prisma.materia.findMany({
        where:   { cuatrimestre: { programaId: programa.id } },
        include: { especialidades: { include: { especialidad: true } } }
    })
    const materiasPorNombre = new Map(todasMaterias.map(m => [m.nombre.toUpperCase(), m]))

    console.log(`✔ Programa: "${NOMBRE_PROGRAMA}"`)
    console.log(`✔ ${todasMaterias.length} materias cargadas\n`)

    let totalDM = 0, totalDE = 0

    for (const perfil of PERFILES) {
        const docente = await prisma.docente.findUnique({ where: { email: perfil.email } })
        if (!docente) {
            console.log(`⚠️  Docente no encontrado: ${perfil.email}`)
            continue
        }
        console.log(`👤 ${docente.nombre} (${docente.tipo})`)

        // Resolver materias por nombre
        const materiasResueltas = []
        for (const nombre of perfil.materias) {
            // Buscar exacto o case-insensitive
            const materia = materiasPorNombre.get(nombre.toUpperCase())
                         || todasMaterias.find(m => m.nombre.toLowerCase() === nombre.toLowerCase())
            if (!materia) {
                console.log(`   ⚠️  Materia no encontrada en el programa: "${nombre}"`)
                continue
            }
            materiasResueltas.push(materia)
        }

        if (materiasResueltas.length === 0) {
            console.log('   ⚠️  Sin materias resueltas — omitido\n')
            continue
        }

        // Crear DocenteMateria
        for (const materia of materiasResueltas) {
            await prisma.docenteMateria.upsert({
                where:  { docenteId_materiaId: { docenteId: docente.id, materiaId: materia.id } },
                update: {},
                create: { docenteId: docente.id, materiaId: materia.id }
            })
        }
        totalDM += materiasResueltas.length
        console.log(`   📚 Materias (${materiasResueltas.length}): ${materiasResueltas.map(m => m.nombre).join(', ')}`)

        // Recopilar especialidades únicas (prioridad mínima gana)
        const espMap = new Map()
        for (const materia of materiasResueltas) {
            for (const me of materia.especialidades) {
                const id = me.especialidadId
                if (!espMap.has(id) || espMap.get(id).prioridad > me.prioridad) {
                    espMap.set(id, { id, nombre: me.especialidad.nombre, prioridad: me.prioridad })
                }
            }
        }

        if (espMap.size === 0) {
            console.log('   ⚠️  Las materias no tienen especialidades — ejecuta seed-especialidades.js primero')
            console.log()
            continue
        }

        // Crear DocenteEspecialidad
        for (const { id: especialidadId } of espMap.values()) {
            await prisma.docenteEspecialidad.upsert({
                where:  { docenteId_especialidadId: { docenteId: docente.id, especialidadId } },
                update: {},
                create: { docenteId: docente.id, especialidadId }
            })
        }
        totalDE += espMap.size

        const espOrdenadas = [...espMap.values()].sort((a, b) => a.prioridad - b.prioridad)
        console.log(`   🏷️  Especialidades (${espMap.size}): ${espOrdenadas.map(e => `${e.nombre}(P${e.prioridad})`).join(', ')}`)

        // Actualizar campo `especialidad` con la especialidad de mayor prioridad
        const principal = espOrdenadas[0]
        await prisma.docente.update({
            where: { id: docente.id },
            data:  { especialidad: principal.nombre }
        })
        console.log(`   ✅ Especialidad principal → "${principal.nombre}"\n`)
    }

    console.log(`✅ Listo: ${totalDM} DocenteMateria · ${totalDE} DocenteEspecialidad creadas.`)
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
