const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Iniciando seed...')

    // ── Usuarios ──────────────────────────────────────────────────
    const hashAdmin = await bcrypt.hash('admin123', 10)
    const hashCoord = await bcrypt.hash('123456', 10)

    const admin = await prisma.usuario.upsert({
        where:  { email: 'admin@fromschedule.com' },
        update: {},
        create: { nombre: 'Administrador', email: 'admin@fromschedule.com', password: hashAdmin, rol: 'ADMIN' }
    })

    const coordUser = await prisma.usuario.upsert({
        where:  { email: 'adimas@upmh.edu.mx' },
        update: {},
        create: { nombre: 'Mtro. Andres Dimas Espino', email: 'adimas@upmh.edu.mx', password: hashCoord, rol: 'COORDINADOR' }
    })

    console.log('✔ Usuarios creados')

    // ── Edificio y salones ────────────────────────────────────────
    const edificio = await prisma.edificio.create({
        data: { nombre: 'UD2' }
    })

    const tiposSalones = [
        { nombre: 'Aula 1',  tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 2',  tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 3',  tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 4',  tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 5',  tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 6',  tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 7',  tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 8',  tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 9',  tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 10', tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 11', tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 12', tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 13', tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 14', tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 15', tipo: 'NORMAL',     capacidad: 35 },
        { nombre: 'Aula 16', tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Aula 17', tipo: 'NORMAL',     capacidad: 40 },
        { nombre: 'Innovacion admin',    tipo: 'MULTIUSOS',  capacidad: 40 },
        { nombre: 'Multimedia admin 1',  tipo: 'MULTIMEDIA', capacidad: 40 },
        { nombre: 'Multimedia admin 2',  tipo: 'MULTIMEDIA', capacidad: 40 },
    ]

    const salones = []
    for (const s of tiposSalones) {
        const salon = await prisma.salon.create({
            data: { ...s, edificioId: edificio.id }
        })
        salones.push(salon)
    }
    console.log('✔ Edificio y salones creados')

    // ── Periodo ───────────────────────────────────────────────────
    const periodo = await prisma.periodo.create({
        data: {
            nombre:     'Enero - Abril 2026',
            fechaInicio: new Date('2026-01-13'),
            fechaFin:    new Date('2026-04-25'),
            estado:      'CAPTURA'
        }
    })
    console.log('✔ Periodo creado')

    // ── Programa ──────────────────────────────────────────────────
    const programa = await prisma.programa.create({
        data: { nombre: 'Licenciatura en Administracion', tipo: 'CARRERA' }
    })

    const tsuGCH  = await prisma.programaTSU.create({ data: { nombre: 'GCH',  programaId: programa.id } })
    const tsuEFEP = await prisma.programaTSU.create({ data: { nombre: 'EFEP', programaId: programa.id } })
    console.log('✔ Programa y TSUs creados')

    // ── Cuatrimestres ─────────────────────────────────────────────
    const c1 = await prisma.cuatrimestre.create({ data: { numero: 1, ciclo: 'BASE',           tsu: null,   programaId: programa.id } })
    const c4g = await prisma.cuatrimestre.create({ data: { numero: 4, ciclo: 'TSU',            tsu: 'GCH',  programaId: programa.id } })
    const c4e = await prisma.cuatrimestre.create({ data: { numero: 4, ciclo: 'TSU',            tsu: 'EFEP', programaId: programa.id } })
    const c7  = await prisma.cuatrimestre.create({ data: { numero: 7, ciclo: 'FORMACION_FINAL', tsu: null,   programaId: programa.id } })
    console.log('✔ Cuatrimestres creados')

    // ── Materias 1° BASE ──────────────────────────────────────────
    const mat1 = [
        { nombre: 'DESARROLLO HUMANO Y VALORES',          horasSemanales: 4  },
        { nombre: 'FUNDAMENTOS MATEMATICOS',              horasSemanales: 7  },
        { nombre: 'FUNDAMENTOS DE LA ADMINISTRACION',     horasSemanales: 4  },
        { nombre: 'CONTABILIDAD I',                       horasSemanales: 6  },
        { nombre: 'COMUNICACION Y HABILIDADES DIGITALES', horasSemanales: 5  },
        { nombre: 'MARCO LEGAL DE LAS ORGANIZACIONES',    horasSemanales: 4  },
        { nombre: 'INGLES I',                             horasSemanales: 15, esIngles: true },
        { nombre: 'TUTORIA',                              horasSemanales: 2,  esTutoria: true },
    ]
    for (const m of mat1) await prisma.materia.create({ data: { ...m, tsu: null, cuatrimestreId: c1.id } })

    // ── Materias 4° GCH ───────────────────────────────────────────
    const mat4g = [
        { nombre: 'SUELDOS Y SALARIOS I',          horasSemanales: 7 },
        { nombre: 'COMPORTAMIENTO ORGANIZACIONAL',  horasSemanales: 5 },
        { nombre: 'ÉTICA PROFESIONAL',              horasSemanales: 4 },
        { nombre: 'GESTIÓN DEL CAPITAL HUMANO',     horasSemanales: 5 },
        { nombre: 'INGLES IV',                      horasSemanales: 8, esIngles: true },
        { nombre: 'INTEGRACIÓN DEL CAPITAL HUMANO', horasSemanales: 5 },
        { nombre: 'LEGISLACIÓN LABORAL',            horasSemanales: 4 },
        { nombre: 'TUTORIA',                        horasSemanales: 2, esTutoria: true },
    ]
    for (const m of mat4g) await prisma.materia.create({ data: { ...m, tsu: 'GCH', cuatrimestreId: c4g.id } })

    // ── Materias 4° EFEP ──────────────────────────────────────────
    const mat4e = [
        { nombre: 'ÉTICA PROFESIONAL',                    horasSemanales: 4 },
        { nombre: 'ADMINISTRACIÓN DE PROYECTOS I',        horasSemanales: 5 },
        { nombre: 'ESTUDIO DE MERCADO',                   horasSemanales: 6 },
        { nombre: 'ESTUDIO TÉCNICO Y ORGANIZACIONAL',     horasSemanales: 6 },
        { nombre: 'FUNDAMENTOS DE SISTEMAS DE PRODUCCIÓN',horasSemanales: 4 },
        { nombre: 'INGLES IV',                            horasSemanales: 8, esIngles: true },
        { nombre: 'INNOVACIÓN Y EMPRENDIMIENTO',          horasSemanales: 5 },
        { nombre: 'TUTORIA',                              horasSemanales: 2, esTutoria: true },
    ]
    for (const m of mat4e) await prisma.materia.create({ data: { ...m, tsu: 'EFEP', cuatrimestreId: c4e.id } })

    // ── Materias 7° FORMACION FINAL ───────────────────────────────
    const mat7 = [
        { nombre: 'COMERCIO INTERNACIONAL',                              horasSemanales: 5 },
        { nombre: 'SUSTENTABILIDAD',                                     horasSemanales: 5 },
        { nombre: 'CONTRIBUCIONES FISCALES',                             horasSemanales: 6 },
        { nombre: 'ADMINISTRACION DE LA PRODUCCION',                     horasSemanales: 6 },
        { nombre: 'SEMINARIO DE LA INNOVACION',                          horasSemanales: 5, tipoSalonRequerido: 'MULTIUSOS' },
        { nombre: 'TECNOLOGIAS DE LA INFORMACION APLICADA A LOS NEGOCIOS', horasSemanales: 4, tipoSalonRequerido: 'MULTIMEDIA' },
        { nombre: 'Inglés VII',                                          horasSemanales: 5, esIngles: true },
        { nombre: 'TUTORIA',                                             horasSemanales: 2, esTutoria: true },
    ]
    for (const m of mat7) await prisma.materia.create({ data: { ...m, tsu: null, cuatrimestreId: c7.id } })
    console.log('✔ Materias creadas')

    // ── Coordinacion ──────────────────────────────────────────────
    const coordinacion = await prisma.coordinacion.create({
        data: {
            periodoId:     periodo.id,
            programaId:    programa.id,
            coordinadorId: coordUser.id,
            estado:        'ABIERTO'
        }
    })
    console.log('✔ Coordinacion creada')

    // ── Salones asignados a coordinacion ──────────────────────────
    const salonesCoord = salones.filter(s =>
        ['Aula 9','Aula 10','Aula 11','Aula 12','Aula 13','Aula 15','Aula 16','Aula 17',
         'Innovacion admin','Multimedia admin 1','Multimedia admin 2'].includes(s.nombre)
    )
    for (const s of salonesCoord) {
        await prisma.coordinacionSalon.create({
            data: { coordinacionId: coordinacion.id, salonId: s.id }
        })
    }
    console.log('✔ Salones asignados')

    console.log('✅ Seed completado exitosamente')
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())