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

// GET /api/coordinaciones/mis-coordinaciones/:usuarioId
router.get('/mis-coordinaciones/:usuarioId', async (req, res) => {
    try {
        const coordinaciones = await prisma.coordinacion.findMany({
            where: { coordinadorId: parseInt(req.params.usuarioId) },
            include: {
                periodo:  true,
                programa: true,
                docentes: { include: { docente: true } },
                grupos:   true
            },
            orderBy: { id: 'desc' }
        })
        res.json(coordinaciones)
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
        const fs   = require('fs')
        const path = require('path')
        const { generarHorariosGeneticos } = require('../algorithm/genetic')
        const { coordinacionIds, usarSemillaManual } = req.body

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
                    disponibilidad:    rel.disponibilidad || {},
                    gradoAcademico:    rel.docente.gradoAcademico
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
                tipoOriginal:  d.tipo_docente,
                tipo_docente:  tipoMap[d.tipo_docente] || 1
            })),
            asignaciones: carga.map(c => ({
                grupoId:            c.grupoId,
                docenteId:          c.docenteId,
                materiaId:          c.materiaId,
                nombreMateria:      c.materia.nombre,
                horasMateria:       c.materia.horasSemanales,
                tsu:                c.materia.tsu || null,
                tipoSalonRequerido: c.materia.tipoSalonRequerido || null,
                mismoHorario:       c.materia.mismoHorario || false,
            })),
            salones: [...salonesMap.values()]
        }

        // ── Semilla manual opcional (warm start) ──────────────────────
        let semillaInicial = null
        if (usarSemillaManual !== false) {
            try {
                const solPath = path.join(__dirname, '../../prisma/_solucion-manual.json')
                if (fs.existsSync(solPath)) {
                    const sol = JSON.parse(fs.readFileSync(solPath, 'utf8'))
                    semillaInicial = []
                    Object.entries(sol.grupos || {}).forEach(([grupoNombre, slots]) => {
                        slots.forEach(s => {
                            if (s.docente && s.materia && s.dia && typeof s.hora === 'number') {
                                semillaInicial.push({ grupo: grupoNombre, ...s })
                            }
                        })
                    })
                    console.log(`[SEMILLA MANUAL] ${semillaInicial.length} slots cargados desde _solucion-manual.json`)
                }
            } catch (e) {
                console.log('[SEMILLA MANUAL] error cargando:', e.message)
                semillaInicial = null
            }
        }

        const resultado = generarHorariosGeneticos(datos, semillaInicial ? { semillaInicial } : {})
        if (resultado.logsGeneticos) resultado.logsGeneticos.forEach(l => console.log(l))

        // ── Persistir en HorarioGrupo ─────────────────────────────────
        const diaEnumMap = {
            lunes: 'LUNES', martes: 'MARTES', miercoles: 'MIERCOLES',
            jueves: 'JUEVES', viernes: 'VIERNES', sabado: 'SABADO'
        }

        // Mapa: "NOMBRE MATERIA (Nombre Docente)" → materiaId
        const docenteNombres = new Map([...docentesMap.values()].map(d => [d.id, d.nombre]))
        const asignacionMap  = new Map()
        carga.forEach(c => {
            const key = `${c.materia.nombre} (${docenteNombres.get(c.docenteId)})`
            if (!asignacionMap.has(key)) asignacionMap.set(key, c.materiaId)
        })

        // Mapa: "Edificio — Salon" → salonId
        const salonNombreMap = new Map()
        salonesCoord.forEach(rel => {
            const label = rel.salon.edificio
                ? `${rel.salon.edificio.nombre} — ${rel.salon.nombre}`
                : rel.salon.nombre
            salonNombreMap.set(label, rel.salonId)
        })

        // Borrar horario previo de estos grupos
        const grupoIds = grupos.map(g => g.id)
        await prisma.horarioGrupo.deleteMany({ where: { grupoId: { in: grupoIds } } })

        // Construir registros agrupando horas consecutivas del mismo bloque
        const registros = []
        for (const grupo of resultado.grupos) {
            for (const [dia, slots] of Object.entries(grupo.dias)) {
                const diaEnum = diaEnumMap[dia]
                if (!diaEnum) continue
                let i = 0
                while (i < slots.length) {
                    const slot = slots[i]
                    if (!slot.materia) { i++; continue }
                    // Extender bloque mientras la materia sea la misma
                    let j = i + 1
                    while (j < slots.length && slots[j].materia === slot.materia) j++
                    const materiaId = asignacionMap.get(slot.materia)
                    const salonId   = slot.salon ? salonNombreMap.get(slot.salon) : null
                    if (materiaId && salonId) {
                        registros.push({
                            grupoId:    grupo.id,
                            materiaId,
                            salonId,
                            dia:        diaEnum,
                            horaInicio: slot.hora,
                            horaFin:    slots[j - 1].hora + 1
                        })
                    }
                    i = j
                }
            }
        }
        if (registros.length > 0) {
            await prisma.horarioGrupo.createMany({ data: registros })
        }

        res.json({ ...resultado, guardado: registros.length })

    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error al generar horarios' })
    }
})

// GET /api/coordinaciones/:id/horario
router.get('/:id/horario', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)

        const grupos = await prisma.grupo.findMany({
            where:   { coordinacionId: coordId },
            include: { cuatrimestre: true },
            orderBy: { nombre: 'asc' }
        })

        const grupoIds = grupos.map(g => g.id)

        const horarios = await prisma.horarioGrupo.findMany({
            where:   { grupoId: { in: grupoIds } },
            include: {
                materia: true,
                salon:   { include: { edificio: true } }
            }
        })

        // Carga académica para conocer el docente de cada materia-grupo
        const carga = await prisma.cargaAcademica.findMany({
            where:   { coordinacionId: coordId },
            include: { docente: true }
        })

        res.json({ grupos, horarios, carga })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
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

// PATCH /api/coordinaciones/:id/carga/aprobar-todo — aprueba todas las asignaciones
router.patch('/:id/carga/aprobar-todo', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)
        const { count } = await prisma.cargaAcademica.updateMany({
            where: { coordinacionId: coordId },
            data:  { estado: 'APROBADO' }
        })
        res.json({ ok: true, actualizados: count })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/coordinaciones/:id/carga/desaprobar-todo — revierte todo a PROPUESTO
router.patch('/:id/carga/desaprobar-todo', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)
        const { count } = await prisma.cargaAcademica.updateMany({
            where: { coordinacionId: coordId },
            data:  { estado: 'PROPUESTO' }
        })
        res.json({ ok: true, actualizados: count })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/coordinaciones/:id/carga/propuestos  — elimina todas las PROPUESTO para re-autoasignar
router.delete('/:id/carga/propuestos', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)
        const { count } = await prisma.cargaAcademica.deleteMany({
            where: { coordinacionId: coordId, estado: 'PROPUESTO' }
        })
        res.json({ ok: true, eliminados: count })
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

// PATCH /api/coordinaciones/:id/carga/:cargaId  — actualiza estado (ej. APROBADO)
router.patch('/:id/carga/:cargaId', async (req, res) => {
    try {
        const { estado } = req.body
        const carga = await prisma.cargaAcademica.update({
            where:   { id: parseInt(req.params.cargaId) },
            data:    { estado },
            include: { docente: true, materia: true, grupo: true }
        })
        res.json(carga)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/coordinaciones/:id/coordinador
router.patch('/:id/coordinador', async (req, res) => {
    try {
        const { coordinadorId } = req.body
        const coordinacion = await prisma.coordinacion.update({
            where:   { id: parseInt(req.params.id) },
            data:    { coordinadorId: parseInt(coordinadorId) },
            include: { periodo: true, programa: true, coordinador: { select: { id: true, nombre: true, email: true } } }
        })
        res.json(coordinacion)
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

// GET /api/coordinaciones/:id/docente/:docenteId/disponibilidad
router.get('/:id/docente/:docenteId/disponibilidad', async (req, res) => {
    try {
        const coordId = parseInt(req.params.id)
        const docenteId = parseInt(req.params.docenteId)

        // Obtener disponibilidad del docente
        const coordDocente = await prisma.coordinacionDocente.findUnique({
            where: { coordinacionId_docenteId: { coordinacionId: coordId, docenteId } },
            include: { docente: true }
        })

        if (!coordDocente) {
            return res.status(404).json({ error: 'Docente no asignado a esta coordinación' })
        }

        // Calcular horas disponibles
        const parseDisp = (s) => {
            if (!s || s === "-") return []
            let h = []
            String(s).split(" ").forEach(r => {
                const [i, f] = r.split("-").map(Number)
                for (let j = i; j < f; j++) h.push(j)
            })
            return h
        }

        const diasSemana = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]
        const disp = coordDocente.disponibilidad || {}
        const horasDisponibles = diasSemana.reduce((total, dia) =>
            total + parseDisp(disp[dia]).length, 0)

        // Obtener carga académica actual
        const carga = await prisma.cargaAcademica.findMany({
            where: { coordinacionId: coordId, docenteId },
            include: { materia: true }
        })

        const horasCarga = carga.reduce((total, c) => total + c.materia.horasSemanales, 0)
        const horasLibres = horasDisponibles - horasCarga

        res.json({
            docenteId,
            nombre: coordDocente.docente.nombre,
            horasDisponibles,
            horasCarga,
            horasLibres,
            puedeTomar: horasLibres > 0,
            disponibilidadDetalle: disp
        })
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
                estandar:   ['PTC','ADMINISTRATIVO','COORDINADOR'].includes(d.tipo) ? 40 : null,
                propuestos: cargaDoc.filter(c => c.estado === 'PROPUESTO').length,
                aprobados:  cargaDoc.filter(c => c.estado === 'APROBADO' || c.estado === 'MODIFICADO').length,
                totalAsig:  cargaDoc.length
            }
        })

        res.json(resultado)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/coordinaciones/:id/carga-horas/:docenteId/aprobar
// Guarda horas manuales y aprueba todas las CargaAcademica PROPUESTO del docente
router.patch('/:id/carga-horas/:docenteId/aprobar', async (req, res) => {
    try {
        const coordId   = parseInt(req.params.id)
        const docenteId = parseInt(req.params.docenteId)
        const { horasInvestigacion, horasGestion, horasAsesorias, alumnosEstadia,
                horasPreparacion, horasClaseMinimas, horasClaseMaximas } = req.body

        await prisma.cargaHorasDocente.upsert({
            where:  { coordinacionId_docenteId: { coordinacionId: coordId, docenteId } },
            update: { horasInvestigacion, horasGestion, horasAsesorias, alumnosEstadia, horasPreparacion, horasClaseMinimas, horasClaseMaximas },
            create: { coordinacionId: coordId, docenteId, horasInvestigacion, horasGestion, horasAsesorias, alumnosEstadia, horasPreparacion, horasClaseMinimas, horasClaseMaximas }
        })

        const { count } = await prisma.cargaAcademica.updateMany({
            where: { coordinacionId: coordId, docenteId, estado: 'PROPUESTO' },
            data:  { estado: 'APROBADO' }
        })

        res.json({ ok: true, aprobadas: count })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/coordinaciones/:id/carga-horas/:docenteId/desaprobar
// Revierte todas las CargaAcademica APROBADO del docente a PROPUESTO
router.patch('/:id/carga-horas/:docenteId/desaprobar', async (req, res) => {
    try {
        const coordId   = parseInt(req.params.id)
        const docenteId = parseInt(req.params.docenteId)

        const { count } = await prisma.cargaAcademica.updateMany({
            where: { coordinacionId: coordId, docenteId, estado: { in: ['APROBADO', 'MODIFICADO'] } },
            data:  { estado: 'PROPUESTO' }
        })

        res.json({ ok: true, revertidas: count })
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

        // Carga actual del docente
        const cargaDocente = await prisma.cargaAcademica.findMany({
            where:   { coordinacionId: coordId, docenteId },
            include: { materia: true },
            orderBy: { id: 'desc' }
        })

        const materiasClase   = cargaDocente.filter(c => !c.materia.esTutoria && !c.materia.esIngles)
        const materiasIngles  = cargaDocente.filter(c => c.materia.esIngles)
        const materiasTutoria = cargaDocente.filter(c => c.materia.esTutoria)

        const quitadas  = []
        const agregadas = []
        let diagnosticoSubida = null

        // ── Ajustar horas clase ───────────────────────────────────────
        if (horasClaseObjetivo !== undefined) {
            const horasClaseActual = [...materiasClase, ...materiasIngles]
                .reduce((s, c) => s + c.materia.horasSemanales, 0)

            if (horasClaseObjetivo < horasClaseActual) {
                // BAJAR: quitar materias de mayor a menor
                let horasAQuitar = horasClaseActual - horasClaseObjetivo
                const ordenadas = [...materiasClase, ...materiasIngles]
                    .sort((a, b) => b.materia.horasSemanales - a.materia.horasSemanales)

                for (const c of ordenadas) {
                    if (horasAQuitar <= 0) break
                    await prisma.cargaAcademica.delete({ where: { id: c.id } })
                    quitadas.push(c.materia.nombre)
                    horasAQuitar -= c.materia.horasSemanales
                }

            } else if (horasClaseObjetivo > horasClaseActual) {
                // SUBIR: buscar materias sin asignar compatibles con el docente
                let horasPorAgregar = horasClaseObjetivo - horasClaseActual
                const horasDeseadas = horasPorAgregar

                // Materias que este docente puede impartir
                const perfil = await prisma.docenteMateria.findMany({ where: { docenteId } })
                const materiaIdsDocente = new Set(perfil.map(p => p.materiaId))
                const sinPerfil = perfil.length === 0
                console.log(`[ajustar-horas] docenteId=${docenteId} perfil=${perfil.length} materias, quiereAgregar=${horasPorAgregar}h`)

                // Todas las materias ya asignadas en esta coordinación
                const cargaToda = await prisma.cargaAcademica.findMany({ where: { coordinacionId: coordId } })
                const asignadasKey = new Set(cargaToda.map(c => `${c.grupoId}_${c.materiaId}`))

                // Grupos de la coordinación con sus materias
                const gruposCoord = await prisma.grupo.findMany({
                    where:   { coordinacionId: coordId },
                    include: { cuatrimestre: { include: { materias: true } } },
                    orderBy: { id: 'asc' }
                })

                let candidatasTotales = 0

                for (const grupo of gruposCoord) {
                    if (horasPorAgregar <= 0) break
                    const materias = grupo.cuatrimestre?.materias || []
                    // Ordenar de menor a mayor para asignar bloques pequeños primero
                    const candidatas = materias
                        .filter(m => !m.esTutoria && !asignadasKey.has(`${grupo.id}_${m.id}`) && materiaIdsDocente.has(m.id))
                        .sort((a, b) => a.horasSemanales - b.horasSemanales)

                    candidatasTotales += candidatas.length

                    for (const m of candidatas) {
                        if (horasPorAgregar <= 0) break
                        await prisma.cargaAcademica.create({
                            data: { coordinacionId: coordId, docenteId, materiaId: m.id, grupoId: grupo.id, estado: 'PROPUESTO' }
                        })
                        asignadasKey.add(`${grupo.id}_${m.id}`)
                        agregadas.push(m.nombre)
                        horasPorAgregar -= m.horasSemanales
                    }
                }

                // Diagnóstico si no se alcanzó el objetivo
                if (horasPorAgregar > 0) {
                    const horasAgregadas = horasDeseadas - horasPorAgregar
                    if (sinPerfil) {
                        diagnosticoSubida = {
                            horasDeseadas, horasAgregadas,
                            razon: 'SIN_PERFIL',
                            mensaje: 'El docente no tiene perfil de materias configurado. Configura qué materias puede impartir en el módulo de Docentes.'
                        }
                    } else if (candidatasTotales === 0) {
                        diagnosticoSubida = {
                            horasDeseadas, horasAgregadas,
                            razon: 'SIN_CANDIDATAS',
                            mensaje: 'No hay materias sin asignar en esta coordinación que sean compatibles con el perfil del docente.'
                        }
                    } else {
                        diagnosticoSubida = {
                            horasDeseadas, horasAgregadas,
                            razon: 'PARCIAL',
                            mensaje: `Solo se pudieron agregar ${horasAgregadas}h de las ${horasDeseadas}h solicitadas. No hay suficientes materias candidatas sin asignar.`
                        }
                    }
                }
            }
        }

        // ── Ajustar horas tutoría ─────────────────────────────────────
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

        console.log(`[ajustar-horas] resultado: quitadas=${quitadas.length}, agregadas=${agregadas.length}, diagnostico=${diagnosticoSubida?.razon || 'ninguno'}`)
        res.json({ ok: true, quitadas, agregadas, diagnostico: diagnosticoSubida })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router