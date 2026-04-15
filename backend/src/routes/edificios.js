const express = require('express')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma = new PrismaClient()

// GET /api/edificios
router.get('/', async (req, res) => {
    try {
        const edificios = await prisma.edificio.findMany({
            include: { salones: true },
            orderBy: { nombre: 'asc' }
        })
        res.json(edificios)
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/edificios
router.post('/', async (req, res) => {
    try {
        const { nombre } = req.body
        const edificio = await prisma.edificio.create({ data: { nombre } })
        res.json(edificio)
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/edificios/salones/:id — editar salón (va ANTES que /:id)
router.put('/salones/:id', async (req, res) => {
    try {
        const { nombre, tipo, capacidad } = req.body
        const salon = await prisma.salon.update({
            where: { id: parseInt(req.params.id) },
            data: { nombre, tipo, capacidad: parseInt(capacidad) }
        })
        res.json(salon)
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/edificios/salones/:id — eliminar salón (va ANTES que /:id)
router.delete('/salones/:id', async (req, res) => {
    try {
        await prisma.salon.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/edificios/:id/salones — agregar salón a edificio
router.post('/:id/salones', async (req, res) => {
    try {
        const { nombre, tipo, capacidad } = req.body
        const salon = await prisma.salon.create({
            data: {
                nombre,
                tipo,
                capacidad:  parseInt(capacidad),
                edificioId: parseInt(req.params.id)
            }
        })
        res.json(salon)
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// PUT /api/edificios/:id — editar edificio
router.put('/:id', async (req, res) => {
    try {
        const { nombre } = req.body
        const edificio = await prisma.edificio.update({
            where: { id: parseInt(req.params.id) },
            data: { nombre }
        })
        res.json(edificio)
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// DELETE /api/edificios/:id — eliminar edificio
router.delete('/:id', async (req, res) => {
    try {
        await prisma.edificio.delete({ where: { id: parseInt(req.params.id) } })
        res.json({ ok: true })
    } catch {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router