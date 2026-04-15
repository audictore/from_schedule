const express  = require('express')
const cors     = require('cors')
require('dotenv').config()

const authRoutes           = require('./routes/auth')
const programasRoutes      = require('./routes/programas')
const edificiosRoutes      = require('./routes/edificios')
const docentesRoutes       = require('./routes/docentes')
const periodosRoutes       = require('./routes/periodos')
const coordinacionesRoutes = require('./routes/coordinaciones')
const especialidadesRoutes = require('./routes/especialidades')

const app  = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.use('/api/auth',           authRoutes)
app.use('/api/programas',      programasRoutes)
app.use('/api/edificios',      edificiosRoutes)
app.use('/api/docentes',       docentesRoutes)
app.use('/api/periodos',       periodosRoutes)
app.use('/api/coordinaciones', coordinacionesRoutes)
app.use('/api/especialidades', especialidadesRoutes)

app.get('/', (req, res) => {
    res.json({ mensaje: 'From Schedule API funcionando ✔' })
})

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`)
})