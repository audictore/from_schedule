// ── Algoritmo Genético (herencia) ─────────────────────────────────────
// Ejecuta múltiples "individuos" (cada uno = una corrida greedy+SA con
// orden aleatorizado de docentes/asignaciones), evalúa su fitness, y
// selecciona el mejor. Cada individuo ya incluye mutación interna (SA).
//
// Fitness = errores (dominante) + costo SA + huecos.
// Elitismo: top-K individuos se re-ejecutan con semillas derivadas del
// mejor, emulando herencia (los hijos exploran alrededor del ganador).

const { generarHorarios } = require('./scheduler')

function mulberry32(seed) {
    return function () {
        let t = seed += 0x6D2B79F5
        t = Math.imul(t ^ t >>> 15, t | 1)
        t ^= t + Math.imul(t ^ t >>> 7, t | 61)
        return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
}

function shuffleCopia(arr, rng) {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
}

// Genera un "cromosoma" = datos con orden perturbado por semilla
function cromosoma(datos, seed) {
    const rng = mulberry32(seed)
    return {
        ...datos,
        docentes:     shuffleCopia(datos.docentes,     rng),
        asignaciones: shuffleCopia(datos.asignaciones, rng),
    }
}

function fitness(r) {
    const err = (r.errores || []).filter(e => !e.startsWith('[TUTORÍA]') && !e.startsWith('[SYNC]')).length
    return err * 1_000_000_000 + (r.costoFinal || 0) + (r.huecos || 0) * 100
}

function generarHorariosGeneticos(datos, opts = {}) {
    const POBLACION    = opts.poblacion    || 6
    const GENERACIONES = opts.generaciones || 2
    const ELITE        = opts.elite        || 2
    const SA_CORTO     = opts.saCorto      || 2500   // ms por individuo en exploración
    const SA_FINAL     = opts.saFinal      || 9000   // ms para pulir al ganador

    const logs = []
    let poblacion = []

    const resumen = r => {
        const err = (r.errores || []).filter(e => !e.startsWith('[TUTORÍA]') && !e.startsWith('[SYNC]')).length
        return `errores=${err} costo=${(r.costoFinal||0).toFixed(0)} huecos=${r.huecos}`
    }

    // ── Generación 0: población inicial con semillas diversas ──────────
    // Si hay semillaInicial (solución manual), el individuo 0 la usa como warm start.
    const semilla = opts.semillaInicial
    for (let i = 0; i < POBLACION; i++) {
        const seed = i === 0 ? 0 : (i * 1337 + 7)
        const ind  = i === 0 ? datos : cromosoma(datos, seed)
        const schedOpts = { tiempoSA: SA_CORTO }
        // Individuos 0 y 1 usan la semilla (si existe): uno con SA corto, otro sin shuffle
        if (semilla && (i === 0 || i === 1)) schedOpts.semillaInicial = semilla
        const r    = generarHorarios(ind, schedOpts)
        r._seed    = seed
        r._conSemilla = !!schedOpts.semillaInicial
        poblacion.push(r)
        logs.push(`[GEN 0 · ind ${i+1}${r._conSemilla ? ' 🌱' : ''}] ${resumen(r)}`)
    }
    poblacion.sort((a, b) => fitness(a) - fitness(b))
    logs.push(`[GEN 0] mejor · ${resumen(poblacion[0])}${poblacion[0]._conSemilla ? ' 🌱' : ''}`)

    // ── Evolución: elite sobrevive; hijos = semillas derivadas ─────────
    for (let g = 1; g <= GENERACIONES; g++) {
        const nueva = poblacion.slice(0, ELITE)
        while (nueva.length < POBLACION) {
            // Torneo entre 3
            const pool = [0, 1, 2].map(() => poblacion[Math.floor(Math.random() * poblacion.length)])
            pool.sort((a, b) => fitness(a) - fitness(b))
            const padre    = pool[0]
            const seedHijo = Math.abs((padre._seed || 1) * 31 + g * 101 + nueva.length * 17 + (Date.now() % 997)) | 0
            const hijo     = generarHorarios(cromosoma(datos, seedHijo), { tiempoSA: SA_CORTO })
            hijo._seed     = seedHijo
            nueva.push(hijo)
        }
        poblacion = nueva.sort((a, b) => fitness(a) - fitness(b))
        logs.push(`[GEN ${g}] mejor · ${resumen(poblacion[0])}`)
    }

    // ── Pulido final: re-ejecutar al ganador con SA largo ──────────────
    const mejorSeed = poblacion[0]._seed || 0
    const finalDatos = mejorSeed === 0 ? datos : cromosoma(datos, mejorSeed)
    const finalOpts  = { tiempoSA: SA_FINAL }
    if (semilla && poblacion[0]._conSemilla) finalOpts.semillaInicial = semilla
    const ganador    = generarHorarios(finalDatos, finalOpts)
    logs.push(`[FINAL] ganador pulido · ${resumen(ganador)}${finalOpts.semillaInicial ? ' 🌱' : ''}`)

    ganador.logsGeneticos = logs
    ganador.poblacionSize = POBLACION
    ganador.generaciones  = GENERACIONES
    return ganador
}

module.exports = { generarHorariosGeneticos }
