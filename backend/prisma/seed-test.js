// seed-test.js — Datos de prueba: Ingeniería en Desarrollo de Software
// Ejecutar: node prisma/seed-test.js

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function main() {
    const NOMBRE_PROGRAMA = 'Ing. en Desarrollo de Software (TEST)'
    const existe = await prisma.programa.findFirst({ where: { nombre: NOMBRE_PROGRAMA } })
    if (existe) {
        console.log('⚠️  Los datos de prueba ya existen.')
        console.log('   Ejecuta: node prisma/seed-test-reset.js   y vuelve a intentarlo.')
        return
    }
    console.log('🌱 Creando datos de prueba IDS...\n')

    // ── 1. Edificio y salones ──────────────────────────────────────
    const edificio = await prisma.edificio.create({ data: { nombre: 'Edificio IDS (TEST)' } })
    const salones = []
    for (let i = 1; i <= 12; i++) {
        salones.push(await prisma.salon.create({
            data: { nombre: `Aula IDS ${i}`, tipo: 'NORMAL', capacidad: 35, edificioId: edificio.id }
        }))
    }
    const salonMulti = await prisma.salon.create({ data: { nombre: 'Lab Multiusos IDS',  tipo: 'MULTIUSOS',  capacidad: 30, edificioId: edificio.id } })
    const salonMedia = await prisma.salon.create({ data: { nombre: 'Lab Multimedia IDS', tipo: 'MULTIMEDIA', capacidad: 30, edificioId: edificio.id } })
    console.log('✔ Edificio y 14 salones')

    // ── 2. Periodo ─────────────────────────────────────────────────
    const periodo = await prisma.periodo.create({
        data: { nombre: 'Prueba Algoritmo IDS 2026', fechaInicio: new Date('2026-01-13'), fechaFin: new Date('2026-04-25'), estado: 'CAPTURA' }
    })
    console.log('✔ Periodo')

    // ── 3. Programa y TSUs ─────────────────────────────────────────
    const programa = await prisma.programa.create({ data: { nombre: NOMBRE_PROGRAMA, tipo: 'CARRERA' } })
    await prisma.programaTSU.create({ data: { nombre: 'BACKEND',  programaId: programa.id } })
    await prisma.programaTSU.create({ data: { nombre: 'FRONTEND', programaId: programa.id } })
    console.log('✔ Programa y TSUs')

    // ── 4. Cuatrimestres ───────────────────────────────────────────
    const c1  = await prisma.cuatrimestre.create({ data: { numero: 1, ciclo: 'BASE',            tsu: null,       programaId: programa.id } })
    const c4b = await prisma.cuatrimestre.create({ data: { numero: 4, ciclo: 'TSU',             tsu: 'BACKEND',  programaId: programa.id } })
    const c4f = await prisma.cuatrimestre.create({ data: { numero: 4, ciclo: 'TSU',             tsu: 'FRONTEND', programaId: programa.id } })
    const c7  = await prisma.cuatrimestre.create({ data: { numero: 7, ciclo: 'FORMACION_FINAL', tsu: null,       programaId: programa.id } })
    console.log('✔ Cuatrimestres')

    // ── 5. Materias ────────────────────────────────────────────────
    // 1° BASE (total 49h/semana)
    const mFundProg = await prisma.materia.create({ data: { nombre: 'FUNDAMENTOS DE PROGRAMACION',  horasSemanales: 7,  tsu: null, cuatrimestreId: c1.id } })
    const mMatDisc  = await prisma.materia.create({ data: { nombre: 'MATEMATICAS DISCRETAS',        horasSemanales: 6,  tsu: null, cuatrimestreId: c1.id } })
    const mBDI      = await prisma.materia.create({ data: { nombre: 'BASES DE DATOS I',             horasSemanales: 5,  tsu: null, cuatrimestreId: c1.id } })
    const mSO       = await prisma.materia.create({ data: { nombre: 'SISTEMAS OPERATIVOS',          horasSemanales: 5,  tsu: null, cuatrimestreId: c1.id } })
    const mRedes    = await prisma.materia.create({ data: { nombre: 'REDES DE COMPUTADORAS',        horasSemanales: 4,  tsu: null, cuatrimestreId: c1.id } })
    const mAlgebra  = await prisma.materia.create({ data: { nombre: 'ALGEBRA LINEAL',               horasSemanales: 5,  tsu: null, cuatrimestreId: c1.id } })
    const mIngI     = await prisma.materia.create({ data: { nombre: 'INGLES I',                     horasSemanales: 15, tsu: null, cuatrimestreId: c1.id, esIngles: true } })
    const mTutI     = await prisma.materia.create({ data: { nombre: 'TUTORIA',                      horasSemanales: 2,  tsu: null, cuatrimestreId: c1.id, esTutoria: true } })

    // 4° BACKEND (total 37h/semana)
    const mPOO     = await prisma.materia.create({ data: { nombre: 'PROGRAMACION ORIENTADA A OBJETOS', horasSemanales: 7, tsu: 'BACKEND', cuatrimestreId: c4b.id } })
    const mBDAdv   = await prisma.materia.create({ data: { nombre: 'BASE DE DATOS AVANZADA',           horasSemanales: 6, tsu: 'BACKEND', cuatrimestreId: c4b.id } })
    const mAPIs    = await prisma.materia.create({ data: { nombre: 'SERVICIOS WEB Y APIS',             horasSemanales: 5, tsu: 'BACKEND', cuatrimestreId: c4b.id } })
    const mArqB    = await prisma.materia.create({ data: { nombre: 'ARQUITECTURA DE SOFTWARE',         horasSemanales: 5, tsu: 'BACKEND', cuatrimestreId: c4b.id } })
    const mSegInfo = await prisma.materia.create({ data: { nombre: 'SEGURIDAD INFORMATICA',            horasSemanales: 4, tsu: 'BACKEND', cuatrimestreId: c4b.id } })
    const mIngIVb  = await prisma.materia.create({ data: { nombre: 'INGLES IV',                        horasSemanales: 8, tsu: 'BACKEND', cuatrimestreId: c4b.id, esIngles: true } })
    const mTutIVb  = await prisma.materia.create({ data: { nombre: 'TUTORIA',                          horasSemanales: 2, tsu: 'BACKEND', cuatrimestreId: c4b.id, esTutoria: true } })

    // 4° FRONTEND (total 37h/semana)
    const mWebFront   = await prisma.materia.create({ data: { nombre: 'DESARROLLO WEB FRONTEND', horasSemanales: 7, tsu: 'FRONTEND', cuatrimestreId: c4f.id } })
    const mFrameworks = await prisma.materia.create({ data: { nombre: 'FRAMEWORKS JAVASCRIPT',  horasSemanales: 6, tsu: 'FRONTEND', cuatrimestreId: c4f.id } })
    const mUXUI       = await prisma.materia.create({ data: { nombre: 'DISENO UX/UI',           horasSemanales: 5, tsu: 'FRONTEND', cuatrimestreId: c4f.id } })
    const mArqF       = await prisma.materia.create({ data: { nombre: 'ARQUITECTURA DE SOFTWARE', horasSemanales: 5, tsu: 'FRONTEND', cuatrimestreId: c4f.id } })
    const mMovil      = await prisma.materia.create({ data: { nombre: 'APLICACIONES MOVILES',   horasSemanales: 4, tsu: 'FRONTEND', cuatrimestreId: c4f.id } })
    const mIngIVf     = await prisma.materia.create({ data: { nombre: 'INGLES IV',              horasSemanales: 8, tsu: 'FRONTEND', cuatrimestreId: c4f.id, esIngles: true } })
    const mTutIVf     = await prisma.materia.create({ data: { nombre: 'TUTORIA',                horasSemanales: 2, tsu: 'FRONTEND', cuatrimestreId: c4f.id, esTutoria: true } })

    // 7° FORMACION FINAL (total 33h/semana)
    const mCloud    = await prisma.materia.create({ data: { nombre: 'CLOUD COMPUTING',          horasSemanales: 5, tsu: null, cuatrimestreId: c7.id } })
    const mIA       = await prisma.materia.create({ data: { nombre: 'INTELIGENCIA ARTIFICIAL',  horasSemanales: 6, tsu: null, cuatrimestreId: c7.id } })
    const mProyecto = await prisma.materia.create({ data: { nombre: 'PROYECTO INTEGRADOR',      horasSemanales: 6, tsu: null, cuatrimestreId: c7.id, tipoSalonRequerido: 'MULTIUSOS' } })
    const mGestion  = await prisma.materia.create({ data: { nombre: 'GESTION DE TI',            horasSemanales: 4, tsu: null, cuatrimestreId: c7.id } })
    const mIngVII   = await prisma.materia.create({ data: { nombre: 'INGLES VII',               horasSemanales: 5, tsu: null, cuatrimestreId: c7.id, esIngles: true } })
    const mTI       = await prisma.materia.create({ data: { nombre: 'TECNOLOGIAS DE INFORMACION', horasSemanales: 5, tsu: null, cuatrimestreId: c7.id, tipoSalonRequerido: 'MULTIMEDIA' } })
    const mTutVII   = await prisma.materia.create({ data: { nombre: 'TUTORIA',                  horasSemanales: 2, tsu: null, cuatrimestreId: c7.id, esTutoria: true } })
    console.log('✔ Materias (32 materias en 4 cuatrimestres)')

    // ── 6. Coordinador ─────────────────────────────────────────────
    const hash = await bcrypt.hash('123456', 10)
    const coordUser = await prisma.usuario.upsert({
        where:  { email: 'coord.ids.test@uni.edu' },
        update: {},
        create: { nombre: 'Coord. IDS (TEST)', email: 'coord.ids.test@uni.edu', password: hash, rol: 'COORDINADOR' }
    })

    // ── 7. Coordinacion ────────────────────────────────────────────
    const coord = await prisma.coordinacion.create({
        data: { periodoId: periodo.id, programaId: programa.id, coordinadorId: coordUser.id, estado: 'ABIERTO' }
    })
    for (const s of [...salones, salonMulti, salonMedia]) {
        await prisma.coordinacionSalon.create({ data: { coordinacionId: coord.id, salonId: s.id } })
    }
    console.log(`✔ Coordinacion (ID: ${coord.id}) con 14 salones`)

    // ── 8. Grupos ──────────────────────────────────────────────────
    const g1a = await prisma.grupo.create({ data: { nombre: '1A Matutino',   turno: 'MATUTINO',   cantidadAlumnos: 30, cuatrimestreId: c1.id,  coordinacionId: coord.id } })
    const g1b = await prisma.grupo.create({ data: { nombre: '1B Vespertino', turno: 'VESPERTINO', cantidadAlumnos: 28, cuatrimestreId: c1.id,  coordinacionId: coord.id } })
    const g4a = await prisma.grupo.create({ data: { nombre: '4A Backend',    turno: 'MATUTINO',   cantidadAlumnos: 25, cuatrimestreId: c4b.id, coordinacionId: coord.id } })
    const g4b = await prisma.grupo.create({ data: { nombre: '4B Frontend',   turno: 'MATUTINO',   cantidadAlumnos: 22, cuatrimestreId: c4f.id, coordinacionId: coord.id } })
    const g7a = await prisma.grupo.create({ data: { nombre: '7A Matutino',   turno: 'MATUTINO',   cantidadAlumnos: 20, cuatrimestreId: c7.id,  coordinacionId: coord.id } })
    console.log('✔ Grupos (5): 1A mat, 1B vest, 4A backend, 4B frontend, 7A mat')

    // ── 9. Docentes y disponibilidades ────────────────────────────
    // Formato disponibilidad: { lunes: "HH-HH", ... }  (parseDisp genera lista de horas enteras)
    // Matutino  base: [7..17]  |  Vespertino base: [11..20]
    const disp = {
        // PA matutinos
        mendoza:  { lunes:'7-14', martes:'7-14', miercoles:'7-14', jueves:'7-14', viernes:'7-14', sabado:'-' },  // 35h
        sanchez:  { lunes:'7-13', martes:'7-13', miercoles:'7-13', jueves:'7-13', viernes:'-',    sabado:'-' },  // 24h
        vega:     { lunes:'-',    martes:'9-14', miercoles:'9-14', jueves:'9-14', viernes:'9-14', sabado:'-' },  // 20h
        flores:   { lunes:'7-13', martes:'-',    miercoles:'7-13', jueves:'-',    viernes:'7-13', sabado:'-' },  // 18h  (L-Mi-V)
        luna:     { lunes:'-',    martes:'-',    miercoles:'9-14', jueves:'9-14', viernes:'9-14', sabado:'-' },  // 15h  (Mi-J-V)
        // PA vespertinos
        martinez: { lunes:'14-20', martes:'14-20', miercoles:'14-20', jueves:'14-20', viernes:'-',    sabado:'-' }, // 24h
        garcia:   { lunes:'-',     martes:'14-20', miercoles:'14-20', jueves:'14-20', viernes:'-',    sabado:'-' }, // 18h
        torres:   { lunes:'14-21', martes:'14-21', miercoles:'14-21', jueves:'14-21', viernes:'14-21',sabado:'-' }, // 35h
        // PTC (tiempo completo 9-17)
        reyes:    { lunes:'9-17', martes:'9-17', miercoles:'9-17', jueves:'9-17', viernes:'9-17', sabado:'-' },  // 40h
        ortiz:    { lunes:'9-17', martes:'9-17', miercoles:'9-17', jueves:'9-17', viernes:'9-17', sabado:'-' },  // 40h
        ramirez:  { lunes:'9-17', martes:'9-17', miercoles:'9-17', jueves:'9-17', viernes:'9-17', sabado:'-' },  // 40h
        // Inglés — disponibilidad muy justa (simula placa)
        vidal:    { lunes:'7-11', martes:'7-11', miercoles:'7-11', jueves:'7-11', viernes:'7-11', sabado:'-' },  // 20h — Inglés I matutino
        herrera:  { lunes:'14-18',martes:'14-18',miercoles:'14-18',jueves:'14-18',viernes:'14-18',sabado:'-' },  // 20h — Inglés I vespertino
        rios:     { lunes:'8-12', martes:'8-12', miercoles:'8-12', jueves:'8-12', viernes:'8-12', sabado:'-' },  // 20h — Inglés IV (2 grupos = 16h)
        mora:     { lunes:'9-12', martes:'9-12', miercoles:'9-12', jueves:'9-12', viernes:'9-12', sabado:'-' },  // 15h — Inglés VII
    }

    const docentesDef = [
        // [nombre, email, tipo, grado, horasMax, dispKey]
        ['Dr. Carlos Mendoza',    'c.mendoza.test@uni.edu',    'PA',           'DOCTORADO',    24, 'mendoza' ],
        ['Mtra. Laura Sanchez',   'l.sanchez.test@uni.edu',    'PA',           'MAESTRIA',     12, 'sanchez' ],
        ['Ing. Roberto Vega',     'r.vega.test@uni.edu',       'PA',           'LICENCIATURA', 13, 'vega'    ],
        ['Mtra. Ana Flores',      'a.flores.test@uni.edu',     'PA',           'MAESTRIA',     11, 'flores'  ],
        ['Mtra. Sofia Luna',      's.luna.test@uni.edu',       'PA',           'MAESTRIA',     14, 'luna'    ],
        ['Ing. Diego Martinez',   'd.martinez.test@uni.edu',   'PA',           'LICENCIATURA',  7, 'martinez'],
        ['Mtra. Patricia Garcia', 'p.garcia.test@uni.edu',     'PA',           'MAESTRIA',      5, 'garcia'  ],
        ['Dr. Miguel Torres',     'm.torres.test@uni.edu',     'PA',           'DOCTORADO',     9, 'torres'  ],
        ['Dr. Alejandro Reyes',   'a.reyes.test@uni.edu',      'PTC',          'DOCTORADO',    25, 'reyes'   ],
        ['Mtra. Carmen Ortiz',    'c.ortiz.test@uni.edu',      'PTC',          'MAESTRIA',     30, 'ortiz'   ],
        ['Dr. Jose Ramirez',      'j.ramirez.test@uni.edu',    'COORDINADOR',  'DOCTORADO',     8, 'ramirez' ],
        ['Mtra. Elena Vidal',     'e.vidal.test@uni.edu',      'PA',           'MAESTRIA',     15, 'vidal'   ],
        ['Prof. Luis Herrera',    'l.herrera.test@uni.edu',    'PA',           'LICENCIATURA', 15, 'herrera' ],
        ['Prof. Marco Rios',      'm.rios.test@uni.edu',       'PA',           'MAESTRIA',     16, 'rios'    ],
        ['Mtra. Claudia Mora',    'c.mora.test@uni.edu',       'PA',           'MAESTRIA',      5, 'mora'    ],
    ]

    const docs = []
    for (const [nombre, email, tipo, grado, horasMax, dispKey] of docentesDef) {
        const doc = await prisma.docente.create({
            data: { nombre, email, tipo, gradoAcademico: grado, horasClaseMaximas: horasMax }
        })
        await prisma.coordinacionDocente.create({
            data: { coordinacionId: coord.id, docenteId: doc.id, disponibilidad: disp[dispKey] }
        })
        docs.push(doc)
    }
    const [dMendoza, dSanchez, dVega, dFlores, dLuna, dMartinez, dGarcia, dTorres,
           dReyes, dOrtiz, dRamirez, dVidal, dHerrera, dRios, dMora] = docs
    console.log('✔ Docentes (15) con disponibilidades')

    // ── 10. Carga académica ────────────────────────────────────────
    // Docente → Materia → Grupo  (CargaAcademica)
    //
    // GRUPO 1A MATUTINO (49h/semana)
    // Mendoza:  Fund.Prog 7h  |  Reyes: Algebra 5h  |  Flores: BDI 5h
    // Sanchez: MatDisc 6h     |  Vega: SO 5h + Redes 4h
    // Vidal: Inglés I 15h     |  Ramirez: Tutoría 2h
    const carga1A = [
        { docenteId: dMendoza.id,  materiaId: mFundProg.id },
        { docenteId: dSanchez.id,  materiaId: mMatDisc.id  },
        { docenteId: dFlores.id,   materiaId: mBDI.id      },
        { docenteId: dVega.id,     materiaId: mSO.id       },
        { docenteId: dVega.id,     materiaId: mRedes.id    },
        { docenteId: dReyes.id,    materiaId: mAlgebra.id  },
        { docenteId: dVidal.id,    materiaId: mIngI.id     },
        { docenteId: dRamirez.id,  materiaId: mTutI.id     },
    ]

    // GRUPO 1B VESPERTINO (49h/semana)
    // Martinez: Fund.Prog 7h  |  Ortiz: MatDisc 6h + Algebra 5h + Tutoría 2h
    // Garcia: BDI 5h           |  Torres: SO 5h + Redes 4h
    // Herrera: Inglés I 15h
    const carga1B = [
        { docenteId: dMartinez.id, materiaId: mFundProg.id },
        { docenteId: dOrtiz.id,    materiaId: mMatDisc.id  },
        { docenteId: dGarcia.id,   materiaId: mBDI.id      },
        { docenteId: dTorres.id,   materiaId: mSO.id       },
        { docenteId: dTorres.id,   materiaId: mRedes.id    },
        { docenteId: dOrtiz.id,    materiaId: mAlgebra.id  },
        { docenteId: dHerrera.id,  materiaId: mIngI.id     },
        { docenteId: dOrtiz.id,    materiaId: mTutI.id     },
    ]

    // GRUPO 4A BACKEND (37h/semana)
    // Reyes: POO 7h + ArqB 5h + Tutoría 2h  |  Flores: BDAdv 6h
    // Mendoza: APIs 5h  |  Luna: SegInfo 4h  |  Rios: InglésIV 8h
    const carga4A = [
        { docenteId: dReyes.id,   materiaId: mPOO.id     },
        { docenteId: dFlores.id,  materiaId: mBDAdv.id   },
        { docenteId: dMendoza.id, materiaId: mAPIs.id    },
        { docenteId: dReyes.id,   materiaId: mArqB.id    },
        { docenteId: dLuna.id,    materiaId: mSegInfo.id },
        { docenteId: dRios.id,    materiaId: mIngIVb.id  },
        { docenteId: dReyes.id,   materiaId: mTutIVb.id  },
    ]

    // GRUPO 4B FRONTEND (37h/semana)
    // Mendoza: WebFront 7h  |  Luna: Frameworks 6h  |  Vega: Movil 4h
    // Ortiz: UXUI 5h + ArqF 5h + Tutoría 2h  |  Rios: InglésIV 8h
    const carga4B = [
        { docenteId: dMendoza.id, materiaId: mWebFront.id   },
        { docenteId: dLuna.id,    materiaId: mFrameworks.id },
        { docenteId: dOrtiz.id,   materiaId: mUXUI.id       },
        { docenteId: dOrtiz.id,   materiaId: mArqF.id       },
        { docenteId: dVega.id,    materiaId: mMovil.id      },
        { docenteId: dRios.id,    materiaId: mIngIVf.id     },
        { docenteId: dOrtiz.id,   materiaId: mTutIVf.id     },
    ]

    // GRUPO 7A MATUTINO (33h/semana)
    // Mendoza: Cloud 5h  |  Sanchez: IA 6h  |  Reyes: Proyecto 6h (MULTIUSOS)
    // Ramirez: Gestion 4h + Tutoría 2h  |  Mora: InglésVII 5h  |  Ortiz: TI 5h (MULTIMEDIA)
    const carga7A = [
        { docenteId: dMendoza.id, materiaId: mCloud.id    },
        { docenteId: dSanchez.id, materiaId: mIA.id       },
        { docenteId: dReyes.id,   materiaId: mProyecto.id },
        { docenteId: dRamirez.id, materiaId: mGestion.id  },
        { docenteId: dMora.id,    materiaId: mIngVII.id   },
        { docenteId: dOrtiz.id,   materiaId: mTI.id       },
        { docenteId: dRamirez.id, materiaId: mTutVII.id   },
    ]

    for (const [grupo, carga] of [[g1a, carga1A], [g1b, carga1B], [g4a, carga4A], [g4b, carga4B], [g7a, carga7A]]) {
        for (const c of carga) {
            await prisma.cargaAcademica.create({
                data: { ...c, grupoId: grupo.id, coordinacionId: coord.id, estado: 'APROBADO' }
            })
        }
    }
    console.log('✔ Carga académica (37 asignaciones)')

    // ── Resumen ────────────────────────────────────────────────────
    console.log('\n✅ Seed completado!\n')
    console.log('📋 RESUMEN DE CARGAS POR DOCENTE:')
    console.log('   Dr. Carlos Mendoza   (PA  L-V 7-14) : FundProg 7h + APIs 5h + WebFront 7h + Cloud 5h = 24h')
    console.log('   Mtra. Laura Sanchez  (PA  L-J 7-13) : MatDisc 6h + IA 6h = 12h')
    console.log('   Ing. Roberto Vega    (PA  M-V 9-14) : SO 5h + Redes 4h (1A) + Movil 4h (4B) = 13h')
    console.log('   Mtra. Ana Flores     (PA  L/Mi/V 7-13): BDI 5h + BDAdv 6h = 11h')
    console.log('   Mtra. Sofia Luna     (PA  Mi-V 9-14) : SegInfo 4h + Frameworks 6h = 10h  [flexib.5]')
    console.log('   Ing. Diego Martinez  (PA  L-J 14-20) : FundProg 7h (1B vest) = 7h')
    console.log('   Mtra. Patricia Garcia(PA  M-J 14-20) : BDI 5h (1B vest) = 5h')
    console.log('   Dr. Miguel Torres    (PA  L-V 14-21) : SO 5h + Redes 4h (1B vest) = 9h')
    console.log('   Dr. Alejandro Reyes  (PTC L-V 9-17)  : Algebra 5h + POO 7h + ArqB 5h + TutIVb 2h + Proyecto 6h = 25h')
    console.log('   Mtra. Carmen Ortiz   (PTC L-V 9-17)  : MatDisc+Alg+Tut(1B) 13h + UXUI+ArqF+Tut(4B) 12h + TI(7A) 5h = 30h')
    console.log('   Dr. Jose Ramirez     (COORD L-V 9-17): Tut(1A) 2h + Gestion 4h + Tut(7A) 2h = 8h')
    console.log('   Mtra. Elena Vidal    (PA  L-V 7-11)  : InglésI 15h (1A mat) — flexib.5 [PLACA]')
    console.log('   Prof. Luis Herrera   (PA  L-V 14-18) : InglésI 15h (1B vest) — flexib.5 [PLACA]')
    console.log('   Prof. Marco Rios     (PA  L-V 8-12)  : InglésIV 8h+8h = 16h (4A+4B) — flexib.4 [PLACA]')
    console.log('   Mtra. Claudia Mora   (PA  L-V 9-12)  : InglésVII 5h (7A) — flexib.10')
    console.log(`\n🚀 PARA GENERAR HORARIOS:`)
    console.log(`   POST /api/coordinaciones/generar-horarios-global`)
    console.log(`   { "coordinacionIds": [${coord.id}] }`)
    console.log('\n   O desde la UI: Coordinations → ID ' + coord.id + ' → Generar Horarios')
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
