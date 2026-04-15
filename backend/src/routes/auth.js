require('dotenv').config()
const express  = require('express')
const bcrypt   = require('bcryptjs')
const jwt      = require('jsonwebtoken')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma = new PrismaClient()

// GET /api/auth/coordinadores — lista todos los usuarios con rol COORDINADOR
router.get('/coordinadores', async (req, res) => {
    try {
        const usuarios = await prisma.usuario.findMany({
            where: { rol: 'COORDINADOR' },
            select: { id: true, nombre: true, email: true },
            orderBy: { nombre: 'asc' }
        })
        res.json(usuarios)
    } catch (error) {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body

        // Buscar usuario
        const usuario = await prisma.usuario.findUnique({
            where: { email }
        })
        if (!usuario) {
            return res.status(401).json({ error: 'Credenciales incorrectas' })
        }

        // Verificar contraseña
        const valida = await bcrypt.compare(password, usuario.password)
        if (!valida) {
            return res.status(401).json({ error: 'Credenciales incorrectas' })
        }

        // Generar token
        const token = jwt.sign(
            { id: usuario.id, rol: usuario.rol, nombre: usuario.nombre },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        )

        res.json({
            token,
            usuario: {
                id:     usuario.id,
                nombre: usuario.nombre,
                email:  usuario.email,
                rol:    usuario.rol
            }
        })
    } catch (error) {
        res.status(500).json({ error: 'Error del servidor' })
    }
})

module.exports = router
