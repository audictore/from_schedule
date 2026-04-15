const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma  = new PrismaClient()

// GET /api/docentes/todas-las-materias — va ANTES que /:id
router.get('/todas-las-materias', async (req, res) => {
    try {
        const materias = await prisma.materia.findMany({
            include: { cuatrimestre: { include: { programa: true } } },
            orderBy: { nombre: 'asc' }
        })
        res.json(materias)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/docentes
router.get('/', async (req, res) => {
    try {
        const docentes = await prisma.docente.findMany({
            include: {
                coordinaciones: {
                    include: {
                        coordinacion: {
                            include: { programa: true }
                        }
                    }
                }
            },
            orderBy: { nombre: 'asc' }
        })
        res.json(docentes)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/docentes
router.post('/', async (req, res) => {
    try {
        const { nombre, email, tipo, sindicalizado, horasMinSindicato, gradoAcademico, especialidad } = req.body
        const docente = await prisma.docente.create({
            data: {
                nombre,
                email:             email || null,
                tipo,
                sindicalizado:     sindicalizado || false,
                horasMinSindicato: (sindicalizado && tipo === 'PA') ? parseInt(horasMinSindicato) : null,
                gradoAcademico,
                especialidad:      especialidad || null
            }
        })
        res.json(docente)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// GET /api/docentes/:id/materias
router.get('/:id/materias', async (req, res) => {
    try {
        const materias = await prisma.docenteMateria.findMany({
            where:   { docenteId: parseInt(req.params.id) },
            include: { materia: { include: { cuatrimestre: { include: { programa: true } } } } }
        })
        res.json(materias)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/docentes/:id/materias
router.post('/:id/materias', async (req, res) => {
    try {
        const { materiaId } = req.body
        const rel = await prisma.docenteMateria.create({
            data: {
                docenteId: parseInt(req.params.id),
                materiaId: parseInt(materiaId)
            },
            include: { materia: true }
        })
        res.json(rel)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/docentes/:id/materias/:materiaId
router.delete('/:id/materias/:materiaId', async (req, res) => {
    try {
        await prisma.docenteMateria.delete({
            where: {
                docenteId_materiaId: {
                    docenteId: parseInt(req.params.id),
                    materiaId: parseInt(req.params.materiaId)
                }
            }
        })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/docentes/:id
router.put('/:id', async (req, res) => {
    try {
        const { nombre, email, tipo, sindicalizado, horasMinSindicato, gradoAcademico, especialidad } = req.body
        const docente = await prisma.docente.update({
            where: { id: parseInt(req.params.id) },
            data: {
                nombre,
                email:             email || null,
                tipo,
                sindicalizado:     sindicalizado || false,
                horasMinSindicato: (sindicalizado && tipo === 'PA') ? parseInt(horasMinSindicato) : null,
                gradoAcademico,
                especialidad:      especialidad || null
            }
        })
        res.json(docente)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/docentes/:id
router.delete('/:id', async (req, res) => {
    try {
        await prisma.docente.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router