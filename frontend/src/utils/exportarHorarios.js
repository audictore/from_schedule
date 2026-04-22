import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'

const DIAS       = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const DIAS_LABEL = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado' }

// ── Helpers internos ──────────────────────────────────────────────────
function rangoHoras(inicio = 7, fin = 21) {
    return Array.from({ length: fin - inicio }, (_, i) => i + inicio)
}

function parseMateria(txt) {
    if (!txt) return { materia: '', docente: '' }
    const m = txt.match(/^(.+) \((.+)\)$/)
    return m ? { materia: m[1].trim(), docente: m[2].trim() } : { materia: txt, docente: '' }
}

function parseDocenteSlot(txt) {
    if (!txt) return { materia: '', grupo: '' }
    const m = txt.match(/^(.+) \[(.+)\]$/)
    return m ? { materia: m[1].trim(), grupo: m[2].trim() } : { materia: txt, grupo: '' }
}

// Construye matriz [filas=horas+encabezados, cols=día+6días] para un horario
function matrizHorario(data, tipo) {
    const rows = []
    rows.push(['Hora', ...DIAS.map(d => DIAS_LABEL[d])])
    rangoHoras().forEach(h => {
        const fila = [`${h}:00`]
        DIAS.forEach(dia => {
            const slot = data.dias?.[dia]?.find(s => (tipo === 'grupo' ? s.hora === h : s.h === h))
            if (!slot) { fila.push(''); return }
            if (tipo === 'grupo') {
                const { materia, docente } = parseMateria(slot.materia)
                fila.push(`${materia}\n${docente}${slot.salon ? `\n🏫 ${slot.salon}` : ''}`)
            } else {
                const { materia, grupo } = parseDocenteSlot(slot.txt)
                fila.push(`${materia}\n[${grupo}]${slot.salon ? `\n🏫 ${slot.salon}` : ''}`)
            }
        })
        rows.push(fila)
    })
    return rows
}

// ── Sheet: Grupos (todos apilados) ─────────────────────────────────────
function sheetGrupos(grupos) {
    const rows = []
    grupos.forEach((g, i) => {
        if (i > 0) rows.push([])
        rows.push([`GRUPO: ${g.nombre} — ${g.turno?.toUpperCase() || ''}`])
        matrizHorario(g, 'grupo').forEach(r => rows.push(r))
    })
    return XLSX.utils.aoa_to_sheet(rows)
}

// ── Sheet: Docentes ────────────────────────────────────────────────────
function sheetDocentes(docentes) {
    const rows = []
    docentes.forEach((d, i) => {
        if (i > 0) rows.push([])
        rows.push([`DOCENTE: ${d.nombre}`])
        matrizHorario(d, 'docente').forEach(r => rows.push(r))
    })
    return XLSX.utils.aoa_to_sheet(rows)
}

// ── Sheet: Salones (derivado de grupos) ────────────────────────────────
function sheetSalones(grupos) {
    // Mapa: nombreSalon → { dia → { hora → { materia, grupo, docente } } }
    const mapa = new Map()
    grupos.forEach(g => {
        DIAS.forEach(dia => {
            (g.dias?.[dia] || []).forEach(s => {
                if (!s.materia || !s.salon) return
                if (!mapa.has(s.salon)) mapa.set(s.salon, {})
                const salonData = mapa.get(s.salon)
                if (!salonData[dia]) salonData[dia] = {}
                const { materia, docente } = parseMateria(s.materia)
                salonData[dia][s.hora] = { materia, docente, grupo: g.nombre }
            })
        })
    })

    const rows   = []
    const nombres = [...mapa.keys()].sort()
    nombres.forEach((nombre, i) => {
        if (i > 0) rows.push([])
        rows.push([`SALÓN: ${nombre}`])
        rows.push(['Hora', ...DIAS.map(d => DIAS_LABEL[d])])
        const salonData = mapa.get(nombre)
        rangoHoras().forEach(h => {
            const fila = [`${h}:00`]
            DIAS.forEach(dia => {
                const s = salonData[dia]?.[h]
                fila.push(s ? `${s.materia}\n${s.docente}\n[${s.grupo}]` : '')
            })
            rows.push(fila)
        })
    })
    if (!nombres.length) rows.push(['(Sin asignaciones con salón)'])
    return XLSX.utils.aoa_to_sheet(rows)
}

// ── Sheet: No asignados con motivo ─────────────────────────────────────
function sheetNoAsignados(errores) {
    const rows = [['#', 'Docente', 'Grupo', 'Materia', 'Motivo']]
    ;(errores || []).forEach((e, i) => {
        // Formato esperado: "D: X | G: Y | M: Z | ⇒ razon"
        const partesRazon = e.split('⇒')
        const datos       = partesRazon[0] || ''
        const razon       = (partesRazon[1] || '').trim() || '—'
        const dMatch = datos.match(/D:\s*([^|]+)/)
        const gMatch = datos.match(/G:\s*([^|]+)/)
        const mMatch = datos.match(/M:\s*([^|]+)/)
        const docente = dMatch ? dMatch[1].trim() : ''
        const grupo   = gMatch ? gMatch[1].trim() : ''
        const materia = mMatch ? mMatch[1].trim() : ''
        rows.push([i + 1, docente, grupo, materia, razon])
    })
    if (!errores || errores.length === 0) rows.push(['—', '', '', '', 'Sin errores, todo asignado ✓'])
    const ws = XLSX.utils.aoa_to_sheet(rows)
    // Ajustar anchos
    ws['!cols'] = [{ wch: 4 }, { wch: 30 }, { wch: 14 }, { wch: 35 }, { wch: 70 }]
    return ws
}

// ── Sheet: Advertencias (horas mínimas PA) ─────────────────────────────
function sheetAdvertencias(advertencias) {
    const rows = [['#', 'Advertencia']]
    ;(advertencias || []).forEach((a, i) => rows.push([i + 1, a]))
    if (!advertencias || advertencias.length === 0) rows.push(['—', 'Sin advertencias ✓'])
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = [{ wch: 4 }, { wch: 100 }]
    return ws
}

function aplicarWrap(ws) {
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
    for (let R = range.s.r; R <= range.e.r; R++) {
        for (let C = range.s.c; C <= range.e.c; C++) {
            const addr = XLSX.utils.encode_cell({ r: R, c: C })
            const cell = ws[addr]
            if (!cell) continue
            cell.s = { alignment: { wrapText: true, vertical: 'top' } }
        }
    }
    if (!ws['!cols']) ws['!cols'] = []
    const ncols = range.e.c + 1
    for (let i = 0; i < ncols; i++) {
        if (!ws['!cols'][i]) ws['!cols'][i] = { wch: i === 0 ? 7 : 28 }
    }
}

// ── Export principal ───────────────────────────────────────────────────
export function exportarHorarios(resultado, tipo = 'todo') {
    const wb = XLSX.utils.book_new()
    const fecha = new Date().toISOString().slice(0, 10)

    const addSheet = (ws, name) => {
        aplicarWrap(ws)
        XLSX.utils.book_append_sheet(wb, ws, name)
    }

    if (tipo === 'grupos' || tipo === 'todo') addSheet(sheetGrupos(resultado.grupos || []), 'Grupos')
    if (tipo === 'docentes' || tipo === 'todo') addSheet(sheetDocentes(resultado.docentes || []), 'Docentes')
    if (tipo === 'salones' || tipo === 'todo') addSheet(sheetSalones(resultado.grupos || []), 'Salones')
    if (tipo === 'todo') {
        addSheet(sheetNoAsignados(resultado.errores), 'No asignados')
        addSheet(sheetAdvertencias(resultado.advertencias), 'Advertencias')
    }
    // Siempre incluir hoja de no asignados si hay errores
    if (tipo !== 'todo' && (resultado.errores?.length > 0)) {
        addSheet(sheetNoAsignados(resultado.errores), 'No asignados')
    }

    const sufijo = { grupos: 'grupos', docentes: 'docentes', salones: 'salones', todo: 'completo' }[tipo]
    const blob = new Blob(
        [XLSX.write(wb, { bookType: 'xlsx', type: 'array' })],
        { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
    )
    saveAs(blob, `horarios-${sufijo}-${fecha}.xlsx`)
}
