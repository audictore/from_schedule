const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma  = new PrismaClient()

// GET /api/programas
router.get('/', async (req, res) => {
    try {
        const programas = await prisma.programa.findMany({ orderBy: { nombre: 'asc' } })
        res.json(programas)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/programas
router.post('/', async (req, res) => {
    try {
        const { nombre, tipo } = req.body
        const programa = await prisma.programa.create({ data: { nombre, tipo } })
        res.json(programa)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/programas/cuatrimestres/:id
router.delete('/cuatrimestres/:id', async (req, res) => {
    try {
        await prisma.cuatrimestre.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/programas/materias/:id
router.delete('/materias/:id', async (req, res) => {
    try {
        await prisma.materia.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/programas/materias/:id
router.put('/materias/:id', async (req, res) => {
    try {
        const { nombre, horasSemanales, tipoSalonRequerido, esTutoria, esIngles, mismoHorario } = req.body
        const materia = await prisma.materia.update({
            where: { id: parseInt(req.params.id) },
            data: {
                nombre,
                horasSemanales:     parseInt(horasSemanales),
                tipoSalonRequerido: tipoSalonRequerido || null,
                esTutoria:          esTutoria    || false,
                esIngles:           esIngles     || false,
                mismoHorario:       mismoHorario || false,
            }
        })
        res.json(materia)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/programas/materias/:id/mismo-horario
router.patch('/materias/:id/mismo-horario', async (req, res) => {
    try {
        const { mismoHorario } = req.body
        const materia = await prisma.materia.update({
            where: { id: parseInt(req.params.id) },
            data:  { mismoHorario: !!mismoHorario }
        })
        res.json(materia)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/programas/tsus/:id
router.delete('/tsus/:id', async (req, res) => {
    try {
        await prisma.programaTSU.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/programas/cuatrimestres/:id/materias
router.get('/cuatrimestres/:id/materias', async (req, res) => {
    try {
        const materias = await prisma.materia.findMany({
            where:   { cuatrimestreId: parseInt(req.params.id) },
            orderBy: { nombre: 'asc' }
        })
        res.json(materias)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/programas/cuatrimestres/:id/materias
router.post('/cuatrimestres/:id/materias', async (req, res) => {
    try {
        const { nombre, horasSemanales, tipoSalonRequerido, esTutoria, esIngles } = req.body

        // Heredar TSU del cuatrimestre padre
        const cuatrimestre = await prisma.cuatrimestre.findUnique({
            where: { id: parseInt(req.params.id) }
        })

        const materia = await prisma.materia.create({
            data: {
                nombre,
                horasSemanales:     parseInt(horasSemanales),
                tipoSalonRequerido: tipoSalonRequerido || null,
                esTutoria:          esTutoria || false,
                esIngles:           esIngles  || false,
                tsu:                cuatrimestre?.tsu || null,
                cuatrimestreId:     parseInt(req.params.id)
            }
        })
        res.json(materia)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/programas/:id/cuatrimestres
router.get('/:id/cuatrimestres', async (req, res) => {
    try {
        const cuatrimestres = await prisma.cuatrimestre.findMany({
            where:   { programaId: parseInt(req.params.id) },
            orderBy: { numero: 'asc' }
        })
        res.json(cuatrimestres)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/programas/:id/cuatrimestres
router.post('/:id/cuatrimestres', async (req, res) => {
    try {
        const { numero, ciclo, tsu } = req.body
        const cuatrimestre = await prisma.cuatrimestre.create({
            data: {
                numero:     parseInt(numero),
                ciclo,
                tsu:        tsu || null,
                programaId: parseInt(req.params.id)
            }
        })
        res.json(cuatrimestre)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/programas/:id/tsus
router.get('/:id/tsus', async (req, res) => {
    try {
        const tsus = await prisma.programaTSU.findMany({
            where:   { programaId: parseInt(req.params.id) },
            orderBy: { nombre: 'asc' }
        })
        res.json(tsus)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/programas/:id/tsus
router.post('/:id/tsus', async (req, res) => {
    try {
        const { nombre } = req.body
        const tsu = await prisma.programaTSU.create({
            data: { nombre, programaId: parseInt(req.params.id) }
        })
        res.json(tsu)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/programas/:id
router.put('/:id', async (req, res) => {
    try {
        const { nombre, tipo } = req.body
        const programa = await prisma.programa.update({
            where: { id: parseInt(req.params.id) },
            data:  { nombre, tipo }
        })
        res.json(programa)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/programas/:id
router.delete('/:id', async (req, res) => {
    try {
        await prisma.programa.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/programas/cuatrimestres/:id
router.put('/cuatrimestres/:id', async (req, res) => {
    try {
        const { numero, ciclo, tsu } = req.body
        const cuatrimestre = await prisma.cuatrimestre.update({
            where: { id: parseInt(req.params.id) },
            data:  { numero: parseInt(numero), ciclo, tsu: tsu || null }
        })
        res.json(cuatrimestre)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/programas/:id/completo — todo de una vez
router.get('/:id/completo', async (req, res) => {
    try {
        const programa = await prisma.programa.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                tsus: { orderBy: { nombre: 'asc' } },
                cuatrimestres: {
                    orderBy: { numero: 'asc' },
                    include: {
                        materias: {
                            orderBy: { nombre: 'asc' },
                            include: {
                                especialidades: {
                                    include: { especialidad: true },
                                    orderBy: { prioridad: 'asc' }
                                }
                            }
                        }
                    }
                }
            }
        })
        res.json(programa)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router