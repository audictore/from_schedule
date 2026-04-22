// seed-admin-carga.js — Datos reales LAGE mayo-agosto 2026
// Agrega cuatris 2°/5°GCH/5°EFEP/8° al programa "Licenciatura en Administracion"
// Incluye docentes, grupos, materias (con inglés), carga, horas, y disponibilidades.
// Idempotente — se puede correr múltiples veces sin duplicar.
// Ejecutar: node prisma/seed-admin-carga.js

const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const NOMBRE_PROGRAMA = 'Licenciatura en Administracion'

// Mapa categoría Excel → enum TipoDocente del schema
const TIPO_MAP = {
    'PTC Investigador':  'PTC',
    'PA':                'PA',
    'Técnico Académico': 'ADMINISTRATIVO',
    'Director':          'COORDINADOR',
}

// Disponibilidades extraídas del Excel "Disponibilidades de horarios.xlsx"
const DISPONIBILIDADES = {
    'Gabriela Lazcano Cortes':            { lunes:'12-21', martes:'12-21', miercoles:'9-17',  jueves:'9-17',  viernes:'7-15',  sabado:'-' },
    'Mariana Santillán Arroyo':           { lunes:'9-17',  martes:'13-21', miercoles:'9-17',  jueves:'9-17',  viernes:'9-17',  sabado:'-' },
    'Horacio Sánchez Hernández':          { lunes:'7-15',  martes:'7-21',  miercoles:'7-15',  jueves:'7-21',  viernes:'13-21', sabado:'-' },
    'Irma Elizabeth Bautista Valencia':   { lunes:'13-21', martes:'13-21', miercoles:'9-17',  jueves:'7-15',  viernes:'7-15',  sabado:'-' },
    'Abner Hesli Rojas Calva':            { lunes:'-',     martes:'11-21', miercoles:'11-16', jueves:'17-21', viernes:'11-16', sabado:'-' },
    'Marco Antonio Hernandez Granados':   { lunes:'13-21', martes:'13-21', miercoles:'13-21', jueves:'13-21', viernes:'13-21', sabado:'-' },
    'Karla Escalante Alarcón':            { lunes:'7-21',  martes:'7-21',  miercoles:'7-21',  jueves:'7-21',  viernes:'7-21',  sabado:'-' },
    'Mitzi Ailed Rosario Morero Ramirez': { lunes:'7-16',  martes:'8-15',  miercoles:'8-16',  jueves:'8-15',  viernes:'8-16',  sabado:'-' },
    'Juan Carlos Rodriguez Olmedo':       { lunes:'12-16', martes:'12-20', miercoles:'12-20', jueves:'12-16', viernes:'-',     sabado:'-' },
    'Guillermo Nicolas Martinez Sanchez': { lunes:'7-21',  martes:'7-21',  miercoles:'7-21',  jueves:'-',     viernes:'-',     sabado:'-' },
    'Iván De la Selva Hernández':         { lunes:'9-19',  martes:'9-19',  miercoles:'9-19',  jueves:'9-19',  viernes:'-',     sabado:'-' },
    'Cristian Arturo Granados Herrera':   { lunes:'-',     martes:'14-21', miercoles:'14-21', jueves:'14-21', viernes:'14-21', sabado:'-' },
    'Victor Daniel Mejia Pineda':         { lunes:'7-21',  martes:'7-21',  miercoles:'7-21',  jueves:'7-21',  viernes:'7-21',  sabado:'-' },
    'Daniela Placido Soriano':            { lunes:'13-21', martes:'13-21', miercoles:'13-21', jueves:'13-21', viernes:'13-19', sabado:'-' },
    'Edgar Quezada Flores':               { lunes:'7-10',  martes:'7-10',  miercoles:'7-10',  jueves:'11-14', viernes:'11-14', sabado:'-' },
    'Circe Ximena Villegas':              { lunes:'7-10',  martes:'7-10',  miercoles:'7-10',  jueves:'11-14', viernes:'11-14', sabado:'-' },
    'Nayeli Perez Garcia':                { lunes:'7-10',  martes:'7-10',  miercoles:'7-10',  jueves:'11-14', viernes:'11-14', sabado:'-' },
    'Sagrario Muñoz Ramirez':             { lunes:'16-21', martes:'16-21', miercoles:'16-21', jueves:'16-21', viernes:'16-21', sabado:'-' },
    'Pendiente':                          { lunes:'18-21', martes:'16-18', miercoles:'18-21', jueves:'19-21', viernes:'16-18', sabado:'-' },
    'Santiago Salvador Marines':          { lunes:'16-18', martes:'18-21', miercoles:'16-18', jueves:'16-19', viernes:'18-21', sabado:'-' },
    'Alonzo Lara Flores':                 { lunes:'7-17',  martes:'7-17',  miercoles:'7-17',  jueves:'7-17',  viernes:'7-17',  sabado:'-' },
    'Andres Dimas Espino':                { lunes:'7-17',  martes:'7-17',  miercoles:'7-17',  jueves:'7-17',  viernes:'7-17',  sabado:'-' },
}

// Docentes del Excel: [nombre, tipo, grado, sindicalizado, disciplina, doc, tut, ases, prep, inv, gest]
const DOCENTES = [
    { nombre: 'Gabriela Lazcano Cortes',             tipo: 'PTC Investigador',  grado: 'DOCTORADO',    sind: false, esp: 'Administración Financiera y de Recursos Humanos', doc: 20, tut: 2, ases: 4, prep: 3, inv: 8, gest: 3 },
    { nombre: 'Mariana Santillán Arroyo',            tipo: 'PTC Investigador',  grado: 'DOCTORADO',    sind: true,  esp: 'Económica Financiera / Innovación',               doc: 20, tut: 2, ases: 4, prep: 4, inv: 7, gest: 3 },
    { nombre: 'Horacio Sánchez Hernández',           tipo: 'PTC Investigador',  grado: 'MAESTRIA',     sind: false, esp: 'Administracion, contable y financiera',           doc: 26, tut: 2, ases: 2, prep: 3, inv: 4, gest: 3 },
    { nombre: 'Irma Elizabeth Bautista Valencia',    tipo: 'PTC Investigador',  grado: 'DOCTORADO',    sind: true,  esp: 'Tecnologías de la Información y Matemáticas',     doc: 22, tut: 2, ases: 3, prep: 3, inv: 7, gest: 3 },
    { nombre: 'Abner Hesli Rojas Calva',             tipo: 'PA',                grado: 'DOCTORADO',    sind: false, esp: 'Ciencia de los materiales',                       doc: 17, tut: 2, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Marco Antonio Hernandez Granados',    tipo: 'PA',                grado: 'MAESTRIA',     sind: false, esp: 'Tecnologías aplicadas a la educación',            doc: 22, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Karla Escalante Alarcón',             tipo: 'PA',                grado: 'MAESTRIA',     sind: false, esp: 'Mercadotecnia',                                   doc: 24, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Mitzi Ailed Rosario Morero Ramirez',  tipo: 'PA',                grado: 'MAESTRIA',     sind: false, esp: 'Mercadotecnia',                                   doc: 24, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Juan Carlos Rodriguez Olmedo',        tipo: 'PA',                grado: 'MAESTRIA',     sind: false, esp: 'Gestión de negocios, gestión y calidad',          doc: 17, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Guillermo Nicolas Martinez Sanchez',  tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Derecho',                                         doc: 21, tut: 2, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Iván De la Selva Hernández',          tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Administración',                                  doc: 10, tut: 2, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Cristian Arturo Granados Herrera',    tipo: 'PA',                grado: 'DOCTORADO',    sind: false, esp: 'Educación',                                       doc: 19, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Victor Daniel Mejia Pineda',          tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Mercadotecnia',                                   doc: 19, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Daniela Placido Soriano',             tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Administración / Inglés',                         doc: 18, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Edgar Quezada Flores',                tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Inglés',                                          doc:  9, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Circe Ximena Villegas',               tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Inglés',                                          doc:  9, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Nayeli Perez Garcia',                 tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Inglés',                                          doc:  9, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Sagrario Muñoz Ramirez',              tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Inglés',                                          doc: 13, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Pendiente',                           tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Inglés',                                          doc:  8, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Santiago Salvador Marines',           tipo: 'PA',                grado: 'LICENCIATURA', sind: false, esp: 'Inglés',                                          doc:  5, tut: 0, ases: 0, prep: 0, inv: 0, gest: 0 },
    { nombre: 'Alonzo Lara Flores',                  tipo: 'Técnico Académico', grado: 'LICENCIATURA', sind: false, esp: 'Tecnologías de la información',                   doc:  0, tut: 2, ases: 0, prep: 0, inv: 0, gest: 38 },
    { nombre: 'Andres Dimas Espino',                 tipo: 'Director',          grado: 'MAESTRIA',     sind: false, esp: 'Administración',                                  doc:  4, tut: 2, ases: 0, prep: 0, inv: 0, gest: 34 },
]

// Email fake estable (snake.case + dominio)
function emailFake(nombre) {
    const n = nombre.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z\s]/g, '').trim().split(/\s+/)
    if (n[0] === 'pendiente') return 'ingles.pendiente@upmh.edu.mx'
    return `${n[0]}.${n[n.length-1]}@upmh.edu.mx`
}

// Materias por cuatri: nombre, horas, [tipoSalonRequerido], [esTutoria], [esIngles]
const MATERIAS_2 = [
    { nombre: 'MICROECONOMIA',                             horasSemanales: 4 },
    { nombre: 'CONTABILIDAD II',                           horasSemanales: 6 },
    { nombre: 'PROBABILIDAD Y ESTADISTICA',                horasSemanales: 5 },
    { nombre: 'HABILIDADES SOCIOEMOCIONALES Y MANEJO DE CONFLICTOS', horasSemanales: 4 },
    { nombre: 'PLANEACION ESTRATEGICA',                    horasSemanales: 6 },
    { nombre: 'DERECHO CORPORATIVO',                       horasSemanales: 5 },
    { nombre: 'INGLES II',                                 horasSemanales: 9, esIngles: true },
    { nombre: 'TUTORIA',                                   horasSemanales: 2, esTutoria: true },
]

const MATERIAS_5GCH = [
    { nombre: 'SUELDOS Y SALARIOS II',                     horasSemanales: 5 },
    { nombre: 'SEGURIDAD E HIGIENE',                       horasSemanales: 4 },
    { nombre: 'PROYECTO INTEGRADOR II',                    horasSemanales: 4 },
    { nombre: 'DESARROLLO DEL CAPITAL HUMANO',             horasSemanales: 7 },
    { nombre: 'DESARROLLO ORGANIZACIONAL',                 horasSemanales: 6 },
    { nombre: 'LIDERAZGO DE EQUIPOS DE ALTO DESEMPEÑO',    horasSemanales: 4 },
    { nombre: 'INGLES V',                                  horasSemanales: 8, esIngles: true },
    { nombre: 'TUTORIA',                                   horasSemanales: 2, esTutoria: true },
]

const MATERIAS_5EFEP = [
    { nombre: 'EVALUACION FINANCIERA DE PROYECTOS',        horasSemanales: 6 },
    { nombre: 'ESTUDIO FINANCIERO',                        horasSemanales: 6 },
    { nombre: 'DIAGNOSTICO LOCAL Y REGIONAL',              horasSemanales: 5 },
    { nombre: 'PROYECTO INTEGRADOR II',                    horasSemanales: 4 },
    { nombre: 'ADMINISTRACION DE PROYECTOS II',            horasSemanales: 5 },
    { nombre: 'LIDERAZGO DE EQUIPOS DE ALTO DESEMPEÑO',    horasSemanales: 4 },
    { nombre: 'INGLES V',                                  horasSemanales: 8, esIngles: true },
    { nombre: 'TUTORIA',                                   horasSemanales: 2, esTutoria: true },
]

const MATERIAS_8 = [
    { nombre: 'FORMULACION DE PROYECTOS',                     horasSemanales: 5 },
    { nombre: 'AUDITORIA ADMINISTRATIVA',                     horasSemanales: 5 },
    { nombre: 'RESPONSABILIDAD SOCIAL EMPRESARIAL',           horasSemanales: 4 },
    { nombre: 'LOGISTICA ADMINISTRATIVA',                     horasSemanales: 5 },
    { nombre: 'EMPRENDIMIENTO',                               horasSemanales: 6 },
    { nombre: 'NEGOCIACION Y TOMA DE DECISIONES EMPRESARIALES', horasSemanales: 5 },
    { nombre: 'INGLES VIII',                                  horasSemanales: 5, esIngles: true },
    { nombre: 'TUTORIA',                                      horasSemanales: 2, esTutoria: true },
]

// Carga: [docente, materia, grupoKey]
const CARGA = [
    // 2°A
    ['Andres Dimas Espino',                'MICROECONOMIA',                                 '2A'],
    ['Horacio Sánchez Hernández',          'CONTABILIDAD II',                               '2A'],
    ['Irma Elizabeth Bautista Valencia',   'PROBABILIDAD Y ESTADISTICA',                    '2A'],
    ['Karla Escalante Alarcón',            'HABILIDADES SOCIOEMOCIONALES Y MANEJO DE CONFLICTOS', '2A'],
    ['Mitzi Ailed Rosario Morero Ramirez', 'PLANEACION ESTRATEGICA',                        '2A'],
    ['Guillermo Nicolas Martinez Sanchez', 'DERECHO CORPORATIVO',                           '2A'],
    ['Edgar Quezada Flores',               'INGLES II',                                     '2A'],
    ['Andres Dimas Espino',                'TUTORIA',                                       '2A'],
    // 2°B
    ['Mariana Santillán Arroyo',           'MICROECONOMIA',                                 '2B'],
    ['Horacio Sánchez Hernández',          'CONTABILIDAD II',                               '2B'],
    ['Irma Elizabeth Bautista Valencia',   'PROBABILIDAD Y ESTADISTICA',                    '2B'],
    ['Karla Escalante Alarcón',            'HABILIDADES SOCIOEMOCIONALES Y MANEJO DE CONFLICTOS', '2B'],
    ['Mitzi Ailed Rosario Morero Ramirez', 'PLANEACION ESTRATEGICA',                        '2B'],
    ['Guillermo Nicolas Martinez Sanchez', 'DERECHO CORPORATIVO',                           '2B'],
    ['Circe Ximena Villegas',              'INGLES II',                                     '2B'],
    ['Horacio Sánchez Hernández',          'TUTORIA',                                       '2B'],
    // 2°C
    ['Mariana Santillán Arroyo',           'MICROECONOMIA',                                 '2C'],
    ['Horacio Sánchez Hernández',          'CONTABILIDAD II',                               '2C'],
    ['Juan Carlos Rodriguez Olmedo',       'PROBABILIDAD Y ESTADISTICA',                    '2C'],
    ['Karla Escalante Alarcón',            'HABILIDADES SOCIOEMOCIONALES Y MANEJO DE CONFLICTOS', '2C'],
    ['Mitzi Ailed Rosario Morero Ramirez', 'PLANEACION ESTRATEGICA',                        '2C'],
    ['Guillermo Nicolas Martinez Sanchez', 'DERECHO CORPORATIVO',                           '2C'],
    ['Nayeli Perez Garcia',                'INGLES II',                                     '2C'],
    ['Alonzo Lara Flores',                 'TUTORIA',                                       '2C'],
    // 5° GCH A
    ['Gabriela Lazcano Cortes',            'SUELDOS Y SALARIOS II',                         '5GCH-A'],
    ['Horacio Sánchez Hernández',          'SEGURIDAD E HIGIENE',                           '5GCH-A'],
    ['Irma Elizabeth Bautista Valencia',   'PROYECTO INTEGRADOR II',                        '5GCH-A'],
    ['Marco Antonio Hernandez Granados',   'DESARROLLO DEL CAPITAL HUMANO',                 '5GCH-A'],
    ['Guillermo Nicolas Martinez Sanchez', 'DESARROLLO ORGANIZACIONAL',                     '5GCH-A'],
    ['Victor Daniel Mejia Pineda',         'LIDERAZGO DE EQUIPOS DE ALTO DESEMPEÑO',        '5GCH-A'],
    ['Sagrario Muñoz Ramirez',             'INGLES V',                                      '5GCH-A'],
    ['Guillermo Nicolas Martinez Sanchez', 'TUTORIA',                                       '5GCH-A'],
    // 5° EFEP A
    ['Mariana Santillán Arroyo',           'EVALUACION FINANCIERA DE PROYECTOS',            '5EFEP-A'],
    ['Juan Carlos Rodriguez Olmedo',       'ESTUDIO FINANCIERO',                            '5EFEP-A'],
    ['Marco Antonio Hernandez Granados',   'DIAGNOSTICO LOCAL Y REGIONAL',                  '5EFEP-A'],
    ['Irma Elizabeth Bautista Valencia',   'PROYECTO INTEGRADOR II',                        '5EFEP-A'],
    ['Victor Daniel Mejia Pineda',         'ADMINISTRACION DE PROYECTOS II',                '5EFEP-A'],
    ['Abner Hesli Rojas Calva',            'LIDERAZGO DE EQUIPOS DE ALTO DESEMPEÑO',        '5EFEP-A'],
    ['Daniela Placido Soriano',            'INGLES V',                                      '5EFEP-A'],
    ['Abner Hesli Rojas Calva',            'TUTORIA',                                       '5EFEP-A'],
    // 5° EFEP B
    ['Mariana Santillán Arroyo',           'EVALUACION FINANCIERA DE PROYECTOS',            '5EFEP-B'],
    ['Juan Carlos Rodriguez Olmedo',       'ESTUDIO FINANCIERO',                            '5EFEP-B'],
    ['Marco Antonio Hernandez Granados',   'DIAGNOSTICO LOCAL Y REGIONAL',                  '5EFEP-B'],
    ['Irma Elizabeth Bautista Valencia',   'PROYECTO INTEGRADOR II',                        '5EFEP-B'],
    ['Victor Daniel Mejia Pineda',         'ADMINISTRACION DE PROYECTOS II',                '5EFEP-B'],
    ['Cristian Arturo Granados Herrera',   'LIDERAZGO DE EQUIPOS DE ALTO DESEMPEÑO',        '5EFEP-B'],
    ['Pendiente',                          'INGLES V',                                      '5EFEP-B'],
    ['Iván De la Selva Hernández',         'TUTORIA',                                       '5EFEP-B'],
    // 8°A
    ['Gabriela Lazcano Cortes',            'FORMULACION DE PROYECTOS',                      '8A'],
    ['Iván De la Selva Hernández',         'AUDITORIA ADMINISTRATIVA',                      '8A'],
    ['Abner Hesli Rojas Calva',            'RESPONSABILIDAD SOCIAL EMPRESARIAL',            '8A'],
    ['Cristian Arturo Granados Herrera',   'LOGISTICA ADMINISTRATIVA',                      '8A'],
    ['Karla Escalante Alarcón',            'EMPRENDIMIENTO',                                '8A'],
    ['Victor Daniel Mejia Pineda',         'NEGOCIACION Y TOMA DE DECISIONES EMPRESARIALES', '8A'],
    ['Sagrario Muñoz Ramirez',             'INGLES VIII',                                   '8A'],
    ['Mariana Santillán Arroyo',           'TUTORIA',                                       '8A'],
    // 8°B
    ['Gabriela Lazcano Cortes',            'FORMULACION DE PROYECTOS',                      '8B'],
    ['Iván De la Selva Hernández',         'AUDITORIA ADMINISTRATIVA',                      '8B'],
    ['Abner Hesli Rojas Calva',            'RESPONSABILIDAD SOCIAL EMPRESARIAL',            '8B'],
    ['Cristian Arturo Granados Herrera',   'LOGISTICA ADMINISTRATIVA',                      '8B'],
    ['Karla Escalante Alarcón',            'EMPRENDIMIENTO',                                '8B'],
    ['Daniela Placido Soriano',            'NEGOCIACION Y TOMA DE DECISIONES EMPRESARIALES', '8B'],
    ['Daniela Placido Soriano',            'INGLES VIII',                                   '8B'],
    ['Irma Elizabeth Bautista Valencia',   'TUTORIA',                                       '8B'],
    // 8°C
    ['Gabriela Lazcano Cortes',            'FORMULACION DE PROYECTOS',                      '8C'],
    ['Abner Hesli Rojas Calva',            'AUDITORIA ADMINISTRATIVA',                      '8C'],
    ['Horacio Sánchez Hernández',          'RESPONSABILIDAD SOCIAL EMPRESARIAL',            '8C'],
    ['Cristian Arturo Granados Herrera',   'LOGISTICA ADMINISTRATIVA',                      '8C'],
    ['Mitzi Ailed Rosario Morero Ramirez', 'EMPRENDIMIENTO',                                '8C'],
    ['Marco Antonio Hernandez Granados',   'NEGOCIACION Y TOMA DE DECISIONES EMPRESARIALES', '8C'],
    ['Santiago Salvador Marines',          'INGLES VIII',                                   '8C'],
    ['Gabriela Lazcano Cortes',            'TUTORIA',                                       '8C'],
]

const GRUPOS = [
    { key: '2A',      nombre: '2°A',        turno: 'MATUTINO',   cant: 35, cuatri: 'c2'  },
    { key: '2B',      nombre: '2°B',        turno: 'MATUTINO',   cant: 35, cuatri: 'c2'  },
    { key: '2C',      nombre: '2°C',        turno: 'MATUTINO',   cant: 35, cuatri: 'c2'  },
    { key: '5GCH-A',  nombre: '5°A GCH',    turno: 'VESPERTINO', cant: 30, cuatri: 'c5g' },
    { key: '5EFEP-A', nombre: '5°A EFEP',   turno: 'VESPERTINO', cant: 30, cuatri: 'c5e' },
    { key: '5EFEP-B', nombre: '5°B EFEP',   turno: 'VESPERTINO', cant: 30, cuatri: 'c5e' },
    { key: '8A',      nombre: '8°A',        turno: 'VESPERTINO', cant: 28, cuatri: 'c8'  },
    { key: '8B',      nombre: '8°B',        turno: 'VESPERTINO', cant: 28, cuatri: 'c8'  },
    { key: '8C',      nombre: '8°C',        turno: 'VESPERTINO', cant: 28, cuatri: 'c8'  },
]

async function main() {
    console.log('🌱 Cargando datos reales LAGE mayo-agosto 2026...\n')

    // 1. Programa
    const programa = await prisma.programa.findFirst({ where: { nombre: NOMBRE_PROGRAMA } })
    if (!programa) {
        console.error(`❌ Programa "${NOMBRE_PROGRAMA}" no existe. Corre seed.js primero.`)
        process.exit(1)
    }
    console.log(`✔ Programa encontrado (id=${programa.id})`)

    // 2. Periodo — actualizar a mayo-agosto 2026
    const coordinacion = await prisma.coordinacion.findFirst({
        where: { programaId: programa.id },
        orderBy: { id: 'asc' },
        include: { periodo: true }
    })
    if (!coordinacion) { console.error('❌ No hay coordinación.'); process.exit(1) }

    await prisma.periodo.update({
        where: { id: coordinacion.periodoId },
        data: {
            nombre:     'Mayo - Agosto 2026',
            fechaInicio: new Date('2026-05-11'),
            fechaFin:    new Date('2026-08-22'),
            estado:      'CAPTURA',
        }
    })
    console.log(`✔ Periodo actualizado → "Mayo - Agosto 2026"`)
    console.log(`✔ Coordinación encontrada (id=${coordinacion.id})`)

    // 3. Cuatrimestres (idempotente)
    async function upsertCuatri(numero, ciclo, tsu) {
        let c = await prisma.cuatrimestre.findFirst({ where: { programaId: programa.id, numero, ciclo, tsu } })
        if (!c) c = await prisma.cuatrimestre.create({ data: { numero, ciclo, tsu, programaId: programa.id } })
        return c
    }
    const cuatriMap = {
        c2:  await upsertCuatri(2, 'BASE',            null),
        c5g: await upsertCuatri(5, 'TSU',             'GCH'),
        c5e: await upsertCuatri(5, 'TSU',             'EFEP'),
        c8:  await upsertCuatri(8, 'FORMACION_FINAL', null),
    }
    console.log('✔ Cuatrimestres: 2° BASE, 5° GCH, 5° EFEP, 8° FORMACION_FINAL')

    // 4. Materias
    async function crearMaterias(cuatri, lista, tsu) {
        const creadas = new Map()
        for (const m of lista) {
            let existente = await prisma.materia.findFirst({
                where: { nombre: m.nombre, cuatrimestreId: cuatri.id }
            })
            if (!existente) {
                existente = await prisma.materia.create({ data: { ...m, tsu, cuatrimestreId: cuatri.id } })
            }
            creadas.set(m.nombre, existente)
        }
        return creadas
    }
    const materias = {
        c2:  await crearMaterias(cuatriMap.c2,  MATERIAS_2,     null),
        c5g: await crearMaterias(cuatriMap.c5g, MATERIAS_5GCH,  'GCH'),
        c5e: await crearMaterias(cuatriMap.c5e, MATERIAS_5EFEP, 'EFEP'),
        c8:  await crearMaterias(cuatriMap.c8,  MATERIAS_8,     null),
    }
    console.log(`✔ Materias (2°:${materias.c2.size}, 5GCH:${materias.c5g.size}, 5EFEP:${materias.c5e.size}, 8°:${materias.c8.size})`)

    // 5. Docentes + CoordinacionDocente + CargaHorasDocente
    const docenteMap = new Map()
    for (const d of DOCENTES) {
        const email = emailFake(d.nombre)
        let docente = await prisma.docente.findUnique({ where: { email } })
        const data = {
            nombre:            d.nombre,
            email,
            tipo:              TIPO_MAP[d.tipo],
            gradoAcademico:    d.grado,
            sindicalizado:     d.sind,
            especialidad:      d.esp,
            horasClaseMaximas: d.doc,
        }
        if (!docente) docente = await prisma.docente.create({ data })
        else          docente = await prisma.docente.update({ where: { id: docente.id }, data })

        // CoordinacionDocente con disponibilidad
        const disp = DISPONIBILIDADES[d.nombre] || null
        const rel  = await prisma.coordinacionDocente.findUnique({
            where: { coordinacionId_docenteId: { coordinacionId: coordinacion.id, docenteId: docente.id } }
        })
        if (!rel) {
            await prisma.coordinacionDocente.create({
                data: { coordinacionId: coordinacion.id, docenteId: docente.id, disponibilidad: disp }
            })
        } else {
            await prisma.coordinacionDocente.update({
                where: { coordinacionId_docenteId: { coordinacionId: coordinacion.id, docenteId: docente.id } },
                data:  { disponibilidad: disp }
            })
        }

        // CargaHorasDocente
        await prisma.cargaHorasDocente.upsert({
            where:  { coordinacionId_docenteId: { coordinacionId: coordinacion.id, docenteId: docente.id } },
            update: {
                horasInvestigacion: d.inv,
                horasGestion:       d.gest,
                horasAsesorias:     d.ases,
                horasPreparacion:   d.prep,
                horasClaseMinimas:  d.doc,
            },
            create: {
                coordinacionId:     coordinacion.id,
                docenteId:          docente.id,
                horasInvestigacion: d.inv,
                horasGestion:       d.gest,
                horasAsesorias:     d.ases,
                horasPreparacion:   d.prep,
                horasClaseMinimas:  d.doc,
            }
        })
        docenteMap.set(d.nombre, docente)
    }
    console.log(`✔ Docentes (${DOCENTES.length}) + disponibilidades + carga horas`)

    // 6. Grupos
    const grupoMap = new Map()
    for (const g of GRUPOS) {
        let grupo = await prisma.grupo.findFirst({
            where: { nombre: g.nombre, coordinacionId: coordinacion.id, cuatrimestreId: cuatriMap[g.cuatri].id }
        })
        if (!grupo) {
            grupo = await prisma.grupo.create({
                data: {
                    nombre: g.nombre, turno: g.turno, cantidadAlumnos: g.cant,
                    cuatrimestreId: cuatriMap[g.cuatri].id, coordinacionId: coordinacion.id,
                }
            })
        }
        grupoMap.set(g.key, grupo)
    }
    console.log(`✔ Grupos (${GRUPOS.length})`)

    // 7. Carga académica
    const grupoACuatri = Object.fromEntries(GRUPOS.map(g => [g.key, g.cuatri]))
    let creadas = 0, omitidas = 0
    for (const [docNombre, matNombre, grupoKey] of CARGA) {
        const docente = docenteMap.get(docNombre)
        const grupo   = grupoMap.get(grupoKey)
        const cuatri  = grupoACuatri[grupoKey]
        const materia = materias[cuatri].get(matNombre)
        if (!docente || !grupo || !materia) {
            console.warn(`  ⚠️  Falta: ${docNombre} | ${matNombre} | ${grupoKey}`)
            omitidas++; continue
        }
        const existente = await prisma.cargaAcademica.findFirst({
            where: { coordinacionId: coordinacion.id, docenteId: docente.id, materiaId: materia.id, grupoId: grupo.id }
        })
        if (existente) { omitidas++; continue }
        await prisma.cargaAcademica.create({
            data: { coordinacionId: coordinacion.id, docenteId: docente.id, materiaId: materia.id, grupoId: grupo.id, estado: 'APROBADO' }
        })
        creadas++
    }
    console.log(`✔ CargaAcademica (creadas: ${creadas}, omitidas: ${omitidas})`)

    console.log('\n✅ Seed completado.')
    console.log('📋 Resumen:')
    console.log(`   • ${DOCENTES.length} docentes con disponibilidad real`)
    console.log(`   • ${GRUPOS.length} grupos (3 matutinos + 6 vespertinos)`)
    console.log(`   • ${CARGA.length} asignaciones CargaAcademica`)
    console.log('\n🔎 Pendientes:')
    console.log('   • Corre seed-especialidades.js para MateriaEspecialidad')
    console.log('   • Revisa docente "Pendiente" (Inglés V 5°B EFEP) — disponibilidad tentativa')
}

main()
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
