const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma  = new PrismaClient()

// GET /api/especialidades
router.get('/', async (req, res) => {
    try {
        const especialidades = await prisma.especialidad.findMany({
            orderBy: { nombre: 'asc' }
        })
        res.json(especialidades)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/especialidades
router.post('/', async (req, res) => {
    try {
        const { nombre } = req.body
        const especialidad = await prisma.especialidad.create({ data: { nombre } })
        res.json(especialidad)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/especialidades/:id
router.put('/:id', async (req, res) => {
    try {
        const { nombre } = req.body
        const especialidad = await prisma.especialidad.update({
            where: { id: parseInt(req.params.id) },
            data:  { nombre }
        })
        res.json(especialidad)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/especialidades/:id
router.delete('/:id', async (req, res) => {
    try {
        await prisma.especialidad.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/especialidades/materia/:materiaId — especialidades de una materia
router.get('/materia/:materiaId', async (req, res) => {
    try {
        const esp = await prisma.materiaEspecialidad.findMany({
            where:   { materiaId: parseInt(req.params.materiaId) },
            include: { especialidad: true },
            orderBy: { prioridad: 'asc' }
        })
        res.json(esp)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/especialidades/materia/:materiaId
router.post('/materia/:materiaId', async (req, res) => {
    try {
        const { especialidadId, prioridad } = req.body
        const rel = await prisma.materiaEspecialidad.create({
            data: {
                materiaId:     parseInt(req.params.materiaId),
                especialidadId: parseInt(especialidadId),
                prioridad:     parseInt(prioridad) || 1
            },
            include: { especialidad: true }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/especialidades/materia/:materiaId/:especialidadId
router.delete('/materia/:materiaId/:especialidadId', async (req, res) => {
    try {
        await prisma.materiaEspecialidad.delete({
            where: {
                materiaId_especialidadId: {
                    materiaId:     parseInt(req.params.materiaId),
                    especialidadId: parseInt(req.params.especialidadId)
                }
            }
        })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/especialidades/docente/:docenteId
router.get('/docente/:docenteId', async (req, res) => {
    try {
        const esp = await prisma.docenteEspecialidad.findMany({
            where:   { docenteId: parseInt(req.params.docenteId) },
            include: { especialidad: true }
        })
        res.json(esp)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/especialidades/docente/:docenteId
router.post('/docente/:docenteId', async (req, res) => {
    try {
        const { especialidadId } = req.body
        const rel = await prisma.docenteEspecialidad.create({
            data: {
                docenteId:     parseInt(req.params.docenteId),
                especialidadId: parseInt(especialidadId)
            },
            include: { especialidad: true }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/especialidades/docente/:docenteId/:especialidadId
router.delete('/docente/:docenteId/:especialidadId', async (req, res) => {
    try {
        await prisma.docenteEspecialidad.delete({
            where: {
                docenteId_especialidadId: {
                    docenteId:     parseInt(req.params.docenteId),
                    especialidadId: parseInt(req.params.especialidadId)
                }
            }
        })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/especialidades/sugerencias/:docenteId
// Devuelve materias que el docente podría impartir según sus especialidades
// GET /api/especialidades/sugerencias/:docenteId
router.get('/sugerencias/:docenteId', async (req, res) => {
    try {
        const docenteId = parseInt(req.params.docenteId)

        const espDocente = await prisma.docenteEspecialidad.findMany({
            where: { docenteId }
        })
        const idsEsp = espDocente.map(e => e.especialidadId)

        if (idsEsp.length === 0) return res.json([])

        const sugerencias = await prisma.materiaEspecialidad.findMany({
            where:   { especialidadId: { in: idsEsp } },
            include: {
                materia:      { include: { cuatrimestre: { include: { programa: true } } } },
                especialidad: true
            },
            orderBy: { prioridad: 'asc' }
        })

        const yaEnPerfil = await prisma.docenteMateria.findMany({
            where: { docenteId }
        })
        const idsEnPerfil = new Set(yaEnPerfil.map(m => m.materiaId))

        // Deduplicar por materiaId — quedarse con la de mayor prioridad (menor número)
        const vistas = new Map()
        sugerencias
            .filter(s => !idsEnPerfil.has(s.materiaId))
            .forEach(s => {
                if (!vistas.has(s.materiaId) || s.prioridad < vistas.get(s.materiaId).prioridad) {
                    vistas.set(s.materiaId, {
                        materiaId:      s.materiaId,
                        nombreMateria:  s.materia.nombre,
                        horasSemanales: s.materia.horasSemanales,
                        programa:       s.materia.cuatrimestre?.programa?.nombre,
                        cuatrimestre:   s.materia.cuatrimestre?.numero,
                        especialidad:   s.especialidad.nombre,
                        prioridad:      s.prioridad
                    })
                }
            })

        res.json([...vistas.values()])
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/especialidades/materia/:materiaId/:especialidadId
router.put('/materia/:materiaId/:especialidadId', async (req, res) => {
    try {
        const { prioridad } = req.body
        const rel = await prisma.materiaEspecialidad.update({
            where: {
                materiaId_especialidadId: {
                    materiaId:      parseInt(req.params.materiaId),
                    especialidadId: parseInt(req.params.especialidadId)
                }
            },
            data:    { prioridad: parseInt(prioridad) },
            include: { especialidad: true }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router