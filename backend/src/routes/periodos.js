const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma = new PrismaClient()

// GET /api/periodos
router.get('/', async (req, res) => {
    try {
        const periodos = await prisma.periodo.findMany({
            orderBy: { fechaInicio: 'desc' }
        })
        res.json(periodos)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/periodos
router.post('/', async (req, res) => {
    try {
        const { nombre, fechaInicio, fechaFin } = req.body
        console.log('Datos recibidos:', { nombre, fechaInicio, fechaFin })
        const periodo = await prisma.periodo.create({
            data: {
                nombre,
                fechaInicio: new Date(fechaInicio),
                fechaFin:    new Date(fechaFin),
                estado:      'CONFIGURACION'
            }
        })
        res.json(periodo)
    } catch (error) {
        console.error('Error completo:', error.message)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/periodos/:id
router.put('/:id', async (req, res) => {
    try {
        const { nombre, fechaInicio, fechaFin, estado } = req.body
        console.log('PUT datos recibidos:', { nombre, fechaInicio, fechaFin, estado })
        const periodo = await prisma.periodo.update({
            where: { id: parseInt(req.params.id) },
            data: {
                nombre,
                fechaInicio: new Date(fechaInicio),
                fechaFin:    new Date(fechaFin),
                estado
            }
        })
        res.json(periodo)
    } catch (error) {
        console.error('Error PUT:', error.message)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/periodos/:id
router.delete('/:id', async (req, res) => {
    try {
        await prisma.periodo.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PATCH /api/periodos/:id/estado — cambiar estado
router.patch('/:id/estado', async (req, res) => {
    try {
        const { estado } = req.body
        const periodo = await prisma.periodo.update({
            where: { id: parseInt(req.params.id) },
            data:  { estado }
        })
        res.json(periodo)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router