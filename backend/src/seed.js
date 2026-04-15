const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
    const password = await bcrypt.hash('admin123', 10)

    const admin = await prisma.usuario.upsert({
        where:  { email: 'admin@fromschedule.com' },
        update: {},
        create: {
            nombre:   'Administrador',
            email:    'admin@fromschedule.com',
            password,
            rol:      'ADMIN'
        }
    })

    console.log('✔ Usuario admin creado:', admin.email)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())