const express = require('express')
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const router = express.Router()
const prisma  = new PrismaClient()

// ── Rutas fijas (sin parámetros variables) van PRIMERO ──────────────

// GET /api/coordinaciones
router.get('/', async (req, res) => {
    try {
        const coordinaciones = await prisma.coordinacion.findMany({
            include: {
                periodo:     true,
                programa:    true,
                coordinador: { select: { id: true, nombre: true, email: true } }
            },
            orderBy: { id: 'desc' }
        })
        res.json(coordinaciones)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones
router.post('/', async (req, res) => {
    try {
        const { periodoId, programaId, nombreCoordinador, emailCoordinador, passwordCoordinador } = req.body
        let usuario = await prisma.usuario.findUnique({ where: { email: emailCoordinador } })
        if (!usuario) {
            const hash = await bcrypt.hash(passwordCoordinador || '123456', 10)
            usuario = await prisma.usuario.create({
                data: { nombre: nombreCoordinador, email: emailCoordinador, password: hash, rol: 'COORDINADOR' }
            })
        }
        const coordinacion = await prisma.coordinacion.create({
            data: { periodoId: parseInt(periodoId), programaId: parseInt(programaId), coordinadorId: usuario.id, estado: 'ABIERTO' },
            include: { periodo: true, programa: true, coordinador: { select: { id: true, nombre: true, email: true } } }
        })
        res.json(coordinacion)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/coordinaciones/mi-coordinacion/:usuarioId
router.get('/mi-coordinacion/:usuarioId', async (req, res) => {
    try {
        const coordinacion = await prisma.coordinacion.findFirst({
            where: { coordinadorId: parseInt(req.params.usuarioId) },
            include: {
                periodo:  true,
                programa: true,
                docentes: { include: { docente: true } },
                grupos:   true
            },
            orderBy: { id: 'desc' }
        })
        res.json(coordinacion)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/coordinaciones/grupos/:id
router.delete('/grupos/:id', async (req, res) => {
    try {
        await prisma.grupo.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/coordinaciones/grupos/:id
router.put('/grupos/:id', async (req, res) => {
    try {
        const { nombre, turno, cantidadAlumnos } = req.body
        const grupo = await prisma.grupo.update({
            where: { id: parseInt(req.params.id) },
            data:  { nombre, turno, cantidadAlumnos: parseInt(cantidadAlumnos) }
        })
        res.json(grupo)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones/generar-horarios-global
router.post('/generar-horarios-global', async (req, res) => {
    try {
        const { generarHorarios } = require('../algorithm/scheduler')
        const { coordinacionIds } = req.body

        if (!coordinacionIds?.length) return res.status(400).json({ error: 'No se seleccionaron coordinaciones' })

        const grupos = await prisma.grupo.findMany({
            where:   { coordinacionId: { in: coordinacionIds } },
            include: { cuatrimestre: true, coordinacion: true }
        })

        const docentesCoord = await prisma.coordinacionDocente.findMany({
            where:   { coordinacionId: { in: coordinacionIds } },
            include: { docente: true }
        })

        const docentesMap = new Map()
        docentesCoord.forEach(rel => {
            if (!docentesMap.has(rel.docenteId)) {
                docentesMap.set(rel.docenteId, {
                    id:                rel.docenteId,
                    nombre:            rel.docente.nombre,
                    tipo_docente:      rel.docente.tipo,
                    horas_extra_clase: 0,
                    disponibilidad:    rel.disponibilidad || {}
                })
            }
        })

        const carga = await prisma.cargaAcademica.findMany({
            where:   { coordinacionId: { in: coordinacionIds } },
            include: { materia: true, docente: true, grupo: true }
        })

        const salonesCoord = await prisma.coordinacionSalon.findMany({
            where:   { coordinacionId: { in: coordinacionIds } },
            include: { salon: { include: { edificio: true } } }
        })

        const salonesMap = new Map()
        salonesCoord.forEach(rel => {
            if (!salonesMap.has(rel.salonId)) {
                salonesMap.set(rel.salonId, {
                    id:        rel.salon.id,
                    nombre:    rel.salon.nombre,
                    tipo:      rel.salon.tipo,
                    capacidad: rel.salon.capacidad,
                    edificio:  rel.salon.edificio?.nombre
                })
            }
        })

        const tipoMap = { PA: 1, PTC: 2, ADMINISTRATIVO: 2, COORDINADOR: 2 }

        const datos = {
            grupos: grupos.map(g => ({
                id:              g.id,
                nombre:          g.nombre,
                turno:           g.turno.toLowerCase(),
                cantidadAlumnos: g.cantidadAlumnos,
                coordinacionId:  g.coordinacionId
            })),
            docentes: [...docentesMap.values()].map(d => ({
                ...d,
                tipo_docente: tipoMap[d.tipo_docente] || 1
            })),
            asignaciones: carga.map(c => ({
                grupoId:            c.grupoId,
                docenteId:          c.docenteId,
                materiaId:          c.materiaId,
                nombreMateria:      c.materia.nombre,
                horasMateria:       c.materia.horasSemanales,
                tsu:                c.materia.tsu || null,
                tipoSalonRequerido: c.materia.tipoSalonRequerido || null
            })),
            salones: [...salonesMap.values()]
        }

        const resultado = generarHorarios(datos)
        res.json(resultado)

    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error al generar horarios' })
    }
})

// ── Rutas con /:id ──────────────────────────────────────────────────

// GET /api/coordinaciones/:id/carga
router.get('/:id/carga', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)
        const grupos = await prisma.grupo.findMany({
            where:   { coordinacionId: coordId },
            include: { cuatrimestre: { include: { materias: true } } },
            orderBy: { nombre: 'asc' }
        })
        const docentes = await prisma.coordinacionDocente.findMany({
            where:   { coordinacionId: coordId },
            include: { docente: { include: { docenteMaterias: { include: { materia: true } } } } }
        })
        const carga = await prisma.cargaAcademica.findMany({
            where:   { coordinacionId: coordId },
            include: { docente: true, materia: true, grupo: true }
        })
        res.json({ grupos, docentes, carga })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones/:id/carga
router.post('/:id/carga', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)
        const { docenteId, materiaId, grupoId } = req.body
        const existe = await prisma.cargaAcademica.findFirst({
            where: { coordinacionId: coordId, materiaId: parseInt(materiaId), grupoId: parseInt(grupoId) }
        })
        let result
        if (existe) {
            result = await prisma.cargaAcademica.update({
                where:   { id: existe.id },
                data:    { docenteId: parseInt(docenteId), estado: 'MODIFICADO' },
                include: { docente: true, materia: true, grupo: true }
            })
        } else {
            result = await prisma.cargaAcademica.create({
                data: {
                    coordinacionId: coordId,
                    docenteId:      parseInt(docenteId),
                    materiaId:      parseInt(materiaId),
                    grupoId:        parseInt(grupoId),
                    estado:         'PROPUESTO'
                },
                include: { docente: true, materia: true, grupo: true }
            })
        }
        res.json(result)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/coordinaciones/:id/carga/:cargaId
router.delete('/:id/carga/:cargaId', async (req, res) => {
    try {
        await prisma.cargaAcademica.delete({ where: { id: parseInt(req.params.cargaId) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/coordinaciones/:id/estado
router.patch('/:id/estado', async (req, res) => {
    try {
        const { estado } = req.body
        const coordinacion = await prisma.coordinacion.update({
            where:   { id: parseInt(req.params.id) },
            data:    { estado },
            include: { periodo: true, programa: true, coordinador: { select: { id: true, nombre: true, email: true } } }
        })
        res.json(coordinacion)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/coordinaciones/:id/docentes
router.get('/:id/docentes', async (req, res) => {
    try {
        const docentes = await prisma.coordinacionDocente.findMany({
            where:   { coordinacionId: parseInt(req.params.id) },
            include: { docente: true }
        })
        res.json(docentes)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones/:id/docentes
router.post('/:id/docentes', async (req, res) => {
    try {
        const { docenteId } = req.body
        const rel = await prisma.coordinacionDocente.create({
            data:    { coordinacionId: parseInt(req.params.id), docenteId: parseInt(docenteId) },
            include: { docente: true }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/coordinaciones/:id/docentes/:docenteId
router.delete('/:id/docentes/:docenteId', async (req, res) => {
    try {
        await prisma.coordinacionDocente.delete({
            where: {
                coordinacionId_docenteId: {
                    coordinacionId: parseInt(req.params.id),
                    docenteId:      parseInt(req.params.docenteId)
                }
            }
        })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/coordinaciones/:id/docentes/:docenteId/disponibilidad
router.put('/:id/docentes/:docenteId/disponibilidad', async (req, res) => {
    try {
        const { disponibilidad } = req.body
        const rel = await prisma.coordinacionDocente.update({
            where: {
                coordinacionId_docenteId: {
                    coordinacionId: parseInt(req.params.id),
                    docenteId:      parseInt(req.params.docenteId)
                }
            },
            data:    { disponibilidad },
            include: { docente: true }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/coordinaciones/:id/grupos
router.get('/:id/grupos', async (req, res) => {
    try {
        const grupos = await prisma.grupo.findMany({
            where:   { coordinacionId: parseInt(req.params.id) },
            include: { cuatrimestre: { include: { programa: true } } },
            orderBy: { nombre: 'asc' }
        })
        res.json(grupos)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones/:id/grupos
router.post('/:id/grupos', async (req, res) => {
    try {
        const { nombre, turno, cantidadAlumnos, cuatrimestreId } = req.body
        const grupo = await prisma.grupo.create({
            data: {
                nombre,
                turno,
                cantidadAlumnos: parseInt(cantidadAlumnos),
                cuatrimestreId:  parseInt(cuatrimestreId),
                coordinacionId:  parseInt(req.params.id)
            }
        })
        res.json(grupo)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/coordinaciones/:id/salones
router.get('/:id/salones', async (req, res) => {
    try {
        const salones = await prisma.salon.findMany({
            include: { edificio: true },
            orderBy: [{ edificio: { nombre: 'asc' } }, { nombre: 'asc' }]
        })
        res.json(salones)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/coordinaciones/:id/salones-asignados
router.get('/:id/salones-asignados', async (req, res) => {
    try {
        const salones = await prisma.coordinacionSalon.findMany({
            where:   { coordinacionId: parseInt(req.params.id) },
            include: { salon: { include: { edificio: true } } }
        })
        res.json(salones)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones/:id/salones-asignados
router.post('/:id/salones-asignados', async (req, res) => {
    try {
        const { salonId } = req.body
        const rel = await prisma.coordinacionSalon.create({
            data: {
                coordinacionId: parseInt(req.params.id),
                salonId:        parseInt(salonId)
            },
            include: { salon: { include: { edificio: true } } }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/coordinaciones/:id/salones-asignados/:salonId
router.delete('/:id/salones-asignados/:salonId', async (req, res) => {
    try {
        await prisma.coordinacionSalon.delete({
            where: {
                coordinacionId_salonId: {
                    coordinacionId: parseInt(req.params.id),
                    salonId:        parseInt(req.params.salonId)
                }
            }
        })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/coordinaciones/:id/salones-asignados/bulk
router.post('/:id/salones-asignados/bulk', async (req, res) => {
    try {
        const coordId      = parseInt(req.params.id)
        const { salonIds } = req.body
        await prisma.coordinacionSalon.deleteMany({ where: { coordinacionId: coordId } })
        if (salonIds?.length > 0) {
            await prisma.coordinacionSalon.createMany({
                data: salonIds.map(id => ({ coordinacionId: coordId, salonId: parseInt(id) }))
            })
        }
        const salones = await prisma.coordinacionSalon.findMany({
            where:   { coordinacionId: coordId },
            include: { salon: { include: { edificio: true } } }
        })
        res.json(salones)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/coordinaciones/:id/carga-horas
router.get('/:id/carga-horas', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)

        const docentesCoord = await prisma.coordinacionDocente.findMany({
            where:   { coordinacionId: coordId },
            include: { docente: true }
        })

        const carga = await prisma.cargaAcademica.findMany({
            where:   { coordinacionId: coordId },
            include: { materia: true }
        })

        const horasGuardadas = await prisma.cargaHorasDocente.findMany({
            where: { coordinacionId: coordId }
        })
        const horasMap = new Map(horasGuardadas.map(h => [h.docenteId, h]))

        const resultado = docentesCoord.map(rel => {
            const d            = rel.docente
            const cargaDoc     = carga.filter(c => c.docenteId === d.id)
            const horasClase   = cargaDoc.filter(c => !c.materia.esTutoria).reduce((s,c) => s + c.materia.horasSemanales, 0)
            const horasTutoria = cargaDoc.filter(c => c.materia.esTutoria).reduce((s,c) => s + c.materia.horasSemanales, 0)
            const manual       = horasMap.get(d.id)
            const alumnosEst   = manual?.alumnosEstadia || 0
            const horasEstadia = Math.floor(alumnosEst / 2)
            const total        = horasClase + horasTutoria +
                (manual?.horasInvestigacion || 0) +
                (manual?.horasGestion       || 0) +
                (manual?.horasAsesorias     || 0) +
                horasEstadia +
                (manual?.horasPreparacion   || 0)

            return {
                docenteId:          d.id,
                nombre:             d.nombre,
                tipo:               d.tipo,
                gradoAcademico:     d.gradoAcademico,
                horasClase,
                horasTutoria,
                horasInvestigacion: manual?.horasInvestigacion || 0,
                horasGestion:       manual?.horasGestion       || 0,
                horasAsesorias:     manual?.horasAsesorias     || 0,
                alumnosEstadia:     alumnosEst,
                horasEstadia,
                horasPreparacion:   manual?.horasPreparacion   || 0,
                horasClaseMinimas:  manual?.horasClaseMinimas  || 0,
                horasClaseMaximas:  manual?.horasClaseMaximas  || 0,
                total,
                estandar: ['PTC','ADMINISTRATIVO','COORDINADOR'].includes(d.tipo) ? 40 : null
            }
        })

        res.json(resultado)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/coordinaciones/:id/carga-horas/:docenteId
router.put('/:id/carga-horas/:docenteId', async (req, res) => {
    try {
        const coordId   = parseInt(req.params.id)
        const docenteId = parseInt(req.params.docenteId)
        const {
            horasInvestigacion, horasGestion, horasAsesorias,
            alumnosEstadia, horasPreparacion,
            horasClaseMinimas, horasClaseMaximas
        } = req.body

        const registro = await prisma.cargaHorasDocente.upsert({
            where:  { coordinacionId_docenteId: { coordinacionId: coordId, docenteId } },
            update: { horasInvestigacion, horasGestion, horasAsesorias, alumnosEstadia, horasPreparacion, horasClaseMinimas, horasClaseMaximas },
            create: { coordinacionId: coordId, docenteId, horasInvestigacion, horasGestion, horasAsesorias, alumnosEstadia, horasPreparacion, horasClaseMinimas, horasClaseMaximas }
        })
        res.json(registro)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/coordinaciones/:id
router.delete('/:id', async (req, res) => {
    try {
        await prisma.coordinacion.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/coordinaciones/:id/ajustar-horas/:docenteId
router.put('/:id/ajustar-horas/:docenteId', async (req, res) => {
    try {
        const coordId   = parseInt(req.params.id)
        const docenteId = parseInt(req.params.docenteId)
        const { horasClaseObjetivo, horasTutoriaObjetivo } = req.body

        // Obtener carga actual del docente
        const cargaDocente = await prisma.cargaAcademica.findMany({
            where:   { coordinacionId: coordId, docenteId },
            include: { materia: true },
            orderBy: { id: 'desc' }
        })

        const materiasClase   = cargaDocente.filter(c => !c.materia.esTutoria && !c.materia.esIngles)
        const materiasIngles  = cargaDocente.filter(c => c.materia.esIngles)
        const materiasTutoria = cargaDocente.filter(c => c.materia.esTutoria)

        const quitadas = []

        // Ajustar horas clase
        if (horasClaseObjetivo !== undefined) {
            const horasClaseActual = [...materiasClase, ...materiasIngles]
                .reduce((s, c) => s + c.materia.horasSemanales, 0)

            if (horasClaseObjetivo < horasClaseActual) {
                let horasAQuitar = horasClaseActual - horasClaseObjetivo
                // Quitar primero las materias de mayor hora
                const ordenadas = [...materiasClase, ...materiasIngles]
                    .sort((a, b) => b.materia.horasSemanales - a.materia.horasSemanales)

                for (const c of ordenadas) {
                    if (horasAQuitar <= 0) break
                    await prisma.cargaAcademica.delete({ where: { id: c.id } })
                    quitadas.push(c.materia.nombre)
                    horasAQuitar -= c.materia.horasSemanales
                }
            }
        }

        // Ajustar horas tutoría
        if (horasTutoriaObjetivo !== undefined) {
            const horasTutoriaActual = materiasTutoria
                .reduce((s, c) => s + c.materia.horasSemanales, 0)

            if (horasTutoriaObjetivo < horasTutoriaActual) {
                let horasAQuitar = horasTutoriaActual - horasTutoriaObjetivo
                const ordenadas  = [...materiasTutoria]
                    .sort((a, b) => b.materia.horasSemanales - a.materia.horasSemanales)

                for (const c of ordenadas) {
                    if (horasAQuitar <= 0) break
                    await prisma.cargaAcademica.delete({ where: { id: c.id } })
                    quitadas.push(c.materia.nombre)
                    horasAQuitar -= c.materia.horasSemanales
                }
            }
        }

        res.json({ ok: true, quitadas })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router