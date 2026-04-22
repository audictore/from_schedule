// seed-especialidades.js
// Crea especialidades y las asigna a TODAS las materias de la base de datos.
// Ejecutar: node prisma/seed-especialidades.js

const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// ── 1. Catálogo de especialidades ───────────────────────────────────────────
const ESPECIALIDADES = [
    'Programación',
    'Bases de Datos',
    'Matemáticas',
    'Redes y Comunicaciones',
    'Sistemas Operativos',
    'Inglés',
    'Seguridad Informática',
    'Desarrollo Backend',
    'Desarrollo Frontend',
    'Arquitectura de Software',
    'Diseño UX/UI',
    'Desarrollo Móvil',
    'Cloud Computing',
    'Inteligencia Artificial',
    'Gestión de TI',
    'Tecnologías de Información',
    'Proyecto Integrador',
    'Administración',
    'Contabilidad y Finanzas',
    'Recursos Humanos',
    'Mercadotecnia',
    'Logística y Cadena de Suministro',
    'Estadística',
]

// ── 2. Reglas de asignación ─────────────────────────────────────────────────
// Cada regla: { palabras: [...], especialidades: [{ nombre, prioridad }] }
// Se buscan las palabras (case-insensitive) en el nombre de la materia.
const REGLAS = [
    // Programación
    { palabras: ['PROGRAMACION', 'PROGRAMACIÓN'],
      especialidades: [{ nombre: 'Programación', prioridad: 1 }] },
    { palabras: ['ORIENTADA A OBJETOS', 'POO', 'OOP'],
      especialidades: [{ nombre: 'Programación', prioridad: 1 }, { nombre: 'Desarrollo Backend', prioridad: 2 }] },
    { palabras: ['ALGORITMO'],
      especialidades: [{ nombre: 'Programación', prioridad: 1 }, { nombre: 'Matemáticas', prioridad: 2 }] },
    { palabras: ['ESTRUCTURA DE DATOS', 'ESTRUCTURAS DE DATOS'],
      especialidades: [{ nombre: 'Programación', prioridad: 1 }] },

    // Bases de Datos
    { palabras: ['BASE DE DATOS', 'BASES DE DATOS', 'BD', 'DATABASE'],
      especialidades: [{ nombre: 'Bases de Datos', prioridad: 1 }] },

    // Matemáticas
    { palabras: ['MATEMATICA', 'MATEMÁTICA', 'MATEMATICAS', 'MATEMÁTICAS', 'ALGEBRA', 'ÁLGEBRA',
                 'CALCULO', 'CÁLCULO', 'ESTADISTICA', 'ESTADÍSTICA', 'PROBABILIDAD'],
      especialidades: [{ nombre: 'Matemáticas', prioridad: 1 }] },

    // Redes
    { palabras: ['REDES', 'TELECOMUNICACIONES', 'NETWORKING', 'COMUNICACION', 'COMUNICACIÓN'],
      especialidades: [{ nombre: 'Redes y Comunicaciones', prioridad: 1 }] },

    // Sistemas Operativos
    { palabras: ['SISTEMAS OPERATIVOS', 'SISTEMA OPERATIVO'],
      especialidades: [{ nombre: 'Sistemas Operativos', prioridad: 1 }, { nombre: 'Redes y Comunicaciones', prioridad: 2 }] },

    // Inglés
    { palabras: ['INGLES', 'INGLÉS', 'ENGLISH'],
      especialidades: [{ nombre: 'Inglés', prioridad: 1 }] },

    // Seguridad
    { palabras: ['SEGURIDAD', 'CIBERSEGURIDAD', 'CRIPTOGRAFIA', 'CRIPTOGRAFÍA'],
      especialidades: [{ nombre: 'Seguridad Informática', prioridad: 1 }, { nombre: 'Redes y Comunicaciones', prioridad: 2 }] },

    // Backend / APIs  (evitar 'API' suelto para no matchear 'CAPITAL')
    { palabras: ['SERVICIOS WEB', 'SERVICIOS WEB Y APIS', 'BACKEND', 'SERVIDOR', 'MICROSERVICIOS'],
      especialidades: [{ nombre: 'Desarrollo Backend', prioridad: 1 }, { nombre: 'Programación', prioridad: 2 }] },

    // Frontend
    { palabras: ['FRONTEND', 'WEB FRONT', 'DESARROLLO WEB', 'HTML', 'CSS', 'JAVASCRIPT'],
      especialidades: [{ nombre: 'Desarrollo Frontend', prioridad: 1 }, { nombre: 'Programación', prioridad: 2 }] },
    { palabras: ['FRAMEWORKS'],
      especialidades: [{ nombre: 'Desarrollo Frontend', prioridad: 1 }, { nombre: 'Programación', prioridad: 2 }] },

    // Arquitectura de software
    { palabras: ['ARQUITECTURA DE SOFTWARE', 'ARQUITECTURA DE SISTEMAS', 'PATRONES DE DISEÑO'],
      especialidades: [{ nombre: 'Arquitectura de Software', prioridad: 1 }, { nombre: 'Programación', prioridad: 2 }] },

    // UX/UI
    { palabras: ['UX', 'UI', 'USABILIDAD', 'DISEÑO WEB', 'DISENO WEB', 'EXPERIENCIA DE USUARIO'],
      especialidades: [{ nombre: 'Diseño UX/UI', prioridad: 1 }, { nombre: 'Desarrollo Frontend', prioridad: 2 }] },

    // Móvil  (evitar 'IOS' suelto para no matchear 'SERVICIOS', 'SALARIOS', etc.)
    { palabras: ['MOVIL', 'MÓVIL', 'APLICACIONES MOVILES', 'APLICACIONES MÓVILES', 'ANDROID', 'DESARROLLO IOS', 'SWIFT'],
      especialidades: [{ nombre: 'Desarrollo Móvil', prioridad: 1 }, { nombre: 'Programación', prioridad: 2 }] },

    // Cloud / Infraestructura
    { palabras: ['CLOUD', 'NUBE', 'INFRAESTRUCTURA', 'DEVOPS', 'CONTENEDORES', 'DOCKER', 'KUBERNETES'],
      especialidades: [{ nombre: 'Cloud Computing', prioridad: 1 }, { nombre: 'Sistemas Operativos', prioridad: 2 }] },

    // IA / Machine Learning
    { palabras: ['INTELIGENCIA ARTIFICIAL', 'MACHINE LEARNING', 'APRENDIZAJE AUTOMATICO',
                 'APRENDIZAJE AUTOMÁTICO', 'MINERIA DE DATOS', 'MINERÍA DE DATOS', 'BIG DATA'],
      especialidades: [{ nombre: 'Inteligencia Artificial', prioridad: 1 }, { nombre: 'Matemáticas', prioridad: 2 }] },

    // Gestión de TI / Proyectos
    { palabras: ['GESTION DE TI', 'GESTIÓN DE TI', 'ADMINISTRACION DE TI', 'ADMINISTRACIÓN DE TI',
                 'PROYECTO', 'GESTION DE PROYECTOS', 'GESTIÓN DE PROYECTOS', 'ITIL', 'SCRUM'],
      especialidades: [{ nombre: 'Gestión de TI', prioridad: 1 }] },
    { palabras: ['PROYECTO INTEGRADOR'],
      especialidades: [{ nombre: 'Proyecto Integrador', prioridad: 1 }] },

    // Tecnologías de información
    { palabras: ['TECNOLOGIAS DE INFORMACION', 'TECNOLOGÍAS DE INFORMACIÓN', 'SISTEMAS DE INFORMACION',
                 'SISTEMAS DE INFORMACIÓN', 'TECNOLOGIAS DE LA INFORMACION', 'GESTION DE TI'],
      especialidades: [{ nombre: 'Tecnologías de Información', prioridad: 1 }] },

    // Fundamentos generales de software
    { palabras: ['FUNDAMENTOS DE PROGRAMACION', 'FUNDAMENTOS DE PROGRAMACIÓN',
                 'INTRODUCCION A LA PROGRAMACION', 'INTRODUCCIÓN A LA PROGRAMACIÓN'],
      especialidades: [{ nombre: 'Programación', prioridad: 1 }] },

    // ── Administración y negocios ────────────────────────────────────────
    { palabras: ['ADMINISTRACION', 'ADMINISTRACIÓN', 'EMPRESARIAL', 'ORGANIZACION', 'ORGANIZACIÓN',
                 'DIRECCION', 'DIRECCIÓN'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }] },
    { palabras: ['CONTABILIDAD', 'FINANZAS', 'FINANCIERO', 'FINANCIERA', 'PRESUPUESTO', 'COSTOS'],
      especialidades: [{ nombre: 'Contabilidad y Finanzas', prioridad: 1 }] },
    { palabras: ['RECURSOS HUMANOS', 'TALENTO HUMANO', 'CAPITAL HUMANO', 'NOMINA', 'NÓMINA'],
      especialidades: [{ nombre: 'Recursos Humanos', prioridad: 1 }] },
    { palabras: ['MERCADOTECNIA', 'MARKETING', 'VENTAS', 'PUBLICIDAD', 'COMERCIAL'],
      especialidades: [{ nombre: 'Mercadotecnia', prioridad: 1 }] },
    { palabras: ['LOGISTICA', 'LOGÍSTICA', 'CADENA DE SUMINISTRO', 'INVENTARIO', 'OPERACIONES'],
      especialidades: [{ nombre: 'Logística y Cadena de Suministro', prioridad: 1 }] },
    { palabras: ['ESTADISTICA', 'ESTADÍSTICA', 'BIOESTADISTICA', 'METODOS CUANTITATIVOS',
                 'MÉTODOS CUANTITATIVOS', 'INVESTIGACION DE OPERACIONES', 'INVESTIGACIÓN DE OPERACIONES'],
      especialidades: [{ nombre: 'Estadística', prioridad: 1 }, { nombre: 'Matemáticas', prioridad: 2 }] },

    // Materias transversales / humanidades
    { palabras: ['ETICA', 'ÉTICA', 'VALORES', 'DESARROLLO HUMANO', 'FILOSOFIA', 'FILOSOFÍA'],
      especialidades: [{ nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['EMPRENDIMIENTO', 'INNOVACION', 'INNOVACIÓN', 'SEMINARIO DE LA INNOVACION', 'SEMINARIO DE INNOVACION'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }, { nombre: 'Gestión de TI', prioridad: 2 }] },
    { palabras: ['SUSTENTABILIDAD', 'SOSTENIBILIDAD', 'MEDIO AMBIENTE', 'ECOLOGIA', 'ECOLOGÍA'],
      especialidades: [{ nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['COMERCIO INTERNACIONAL', 'COMERCIO EXTERIOR', 'NEGOCIOS INTERNACIONALES', 'IMPORTACION', 'EXPORTACION'],
      especialidades: [{ nombre: 'Mercadotecnia', prioridad: 1 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['FISCAL', 'IMPUESTOS', 'TRIBUTARIA', 'CONTRIBUCIONES'],
      especialidades: [{ nombre: 'Contabilidad y Finanzas', prioridad: 1 }] },
    { palabras: ['LEGISLACION', 'LEGISLACIÓN', 'LABORAL', 'DERECHO', 'JURIDICO', 'JURÍDICO'],
      especialidades: [{ nombre: 'Recursos Humanos', prioridad: 2 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['PRODUCCION', 'PRODUCCIÓN', 'MANUFACTURA', 'CALIDAD', 'PROCESOS'],
      especialidades: [{ nombre: 'Logística y Cadena de Suministro', prioridad: 1 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['FUNDAMENTOS MATEMATICOS', 'FUNDAMENTOS MATEMÁTICOS', 'MATEMATICAS BASICAS', 'MATEMATICAS APLICADAS'],
      especialidades: [{ nombre: 'Matemáticas', prioridad: 1 }] },
    { palabras: ['ESTUDIO DE MERCADO', 'INVESTIGACION DE MERCADO', 'INVESTIGACIÓN DE MERCADO'],
      especialidades: [{ nombre: 'Mercadotecnia', prioridad: 1 }] },
    { palabras: ['COMPORTAMIENTO ORGANIZACIONAL', 'COMPORTAMIENTO HUMANO'],
      especialidades: [{ nombre: 'Recursos Humanos', prioridad: 1 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['ESTUDIO TECNICO', 'ESTUDIO TÉCNICO', 'ORGANIZACIONAL'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }] },
    { palabras: ['MARCO LEGAL', 'LEGAL DE LAS ORGANIZACIONES'],
      especialidades: [{ nombre: 'Recursos Humanos', prioridad: 2 }, { nombre: 'Administración', prioridad: 1 }] },
    { palabras: ['SUELDOS', 'SALARIOS'],
      especialidades: [{ nombre: 'Contabilidad y Finanzas', prioridad: 1 }, { nombre: 'Recursos Humanos', prioridad: 2 }] },

    // ── Materias LAGE sin clasificar ─────────────────────────────────────────
    { palabras: ['AUDITORIA', 'AUDITORÍA'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }, { nombre: 'Contabilidad y Finanzas', prioridad: 2 }] },
    { palabras: ['DIAGNOSTICO', 'DIAGNÓSTICO'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }] },
    { palabras: ['FORMULACION DE PROYECTOS', 'FORMULACIÓN DE PROYECTOS'],
      especialidades: [{ nombre: 'Gestión de TI', prioridad: 1 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['HABILIDADES SOCIOEMOCIONALES', 'MANEJO DE CONFLICTOS', 'SOCIOEMOCIONAL'],
      especialidades: [{ nombre: 'Recursos Humanos', prioridad: 1 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['LIDERAZGO'],
      especialidades: [{ nombre: 'Recursos Humanos', prioridad: 1 }, { nombre: 'Administración', prioridad: 2 }] },
    { palabras: ['MICROECONOMIA', 'MICROECONOMÍA', 'MACROECONOMIA', 'MACROECONOMÍA', 'ECONOMIA', 'ECONOMÍA'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }, { nombre: 'Estadística', prioridad: 2 }] },
    { palabras: ['NEGOCIACION', 'NEGOCIACIÓN', 'TOMA DE DECISIONES'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }] },
    { palabras: ['PLANEACION', 'PLANEACIÓN', 'PLANEAMIENTO', 'ESTRATEGICA', 'ESTRATÉGICA'],
      especialidades: [{ nombre: 'Administración', prioridad: 1 }] },
]

// ── Función auxiliar: coincidencia con límites de palabra ──────────────────
function coincidePatron(texto, patron) {
    const t = texto.toUpperCase()
    const p = patron.toUpperCase()
    if (!t.includes(p)) return false
    // Si el patrón tiene espacios es una frase → match de substring es suficiente
    if (p.includes(' ')) return true
    // Si es una sola palabra corta, verificar que sea palabra completa (no parte de otra)
    const regex = new RegExp(`(?<![A-ZÁÉÍÓÚÜÑ])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-ZÁÉÍÓÚÜÑ])`, 'i')
    return regex.test(t)
}

// ── Función: encontrar especialidades para una materia ──────────────────────
function clasificarMateria(nombre) {
    const upper = nombre.toUpperCase()
    const resultado = new Map() // nombre_especialidad → prioridad mínima encontrada

    for (const regla of REGLAS) {
        const coincide = regla.palabras.some(p => coincidePatron(upper, p))
        if (!coincide) continue
        for (const { nombre: esp, prioridad } of regla.especialidades) {
            // Si ya existe, conservar la prioridad más alta (número más bajo)
            if (!resultado.has(esp) || resultado.get(esp) > prioridad) {
                resultado.set(esp, prioridad)
            }
        }
    }
    return resultado // Map<string, number>
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
    console.log('🌱 Iniciando seed de especialidades...\n')

    // 1. Crear (o reutilizar) especialidades
    const espMap = new Map() // nombre → id
    for (const nombre of ESPECIALIDADES) {
        const esp = await prisma.especialidad.upsert({
            where:  { nombre },
            update: {},
            create: { nombre }
        })
        espMap.set(nombre, esp.id)
    }
    console.log(`✔ ${ESPECIALIDADES.length} especialidades disponibles`)

    // 2. Obtener todas las materias (sin tutorías ni inglés si se desea)
    const materias = await prisma.materia.findMany({
        where: { esTutoria: false },   // las tutorías no necesitan especialidad
        orderBy: { nombre: 'asc' }
    })
    console.log(`✔ ${materias.length} materias encontradas (excluyendo tutorías)\n`)

    let asignadas = 0
    let sinClasificar = []

    for (const materia of materias) {
        const clasificacion = clasificarMateria(materia.nombre)

        if (clasificacion.size === 0) {
            sinClasificar.push(materia.nombre)
            continue
        }

        for (const [espNombre, prioridad] of clasificacion.entries()) {
            const especialidadId = espMap.get(espNombre)
            if (!especialidadId) continue

            await prisma.materiaEspecialidad.upsert({
                where:  { materiaId_especialidadId: { materiaId: materia.id, especialidadId } },
                update: { prioridad },
                create: { materiaId: materia.id, especialidadId, prioridad }
            })
            asignadas++
        }

        const espNames = [...clasificacion.entries()]
            .map(([n, p]) => `${n} (P${p})`).join(', ')
        console.log(`  ✔ ${materia.nombre}`)
        console.log(`       → ${espNames}`)
    }

    console.log(`\n✅ ${asignadas} asignaciones materia↔especialidad creadas`)

    if (sinClasificar.length > 0) {
        console.log(`\n⚠️  ${sinClasificar.length} materia(s) sin clasificar (agrégalas manualmente):`)
        sinClasificar.forEach(n => console.log(`   - ${n}`))
    } else {
        console.log('✅ Todas las materias fueron clasificadas')
    }
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
