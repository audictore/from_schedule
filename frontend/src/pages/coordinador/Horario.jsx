import { useState, useEffect } from 'react'
import axios from 'axios'
import { PeriodoSelector } from '../../components/PeriodoSelector'

const DIAS       = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO']
const DIAS_LABEL = { LUNES: 'Lun', MARTES: 'Mar', MIERCOLES: 'Mié', JUEVES: 'Jue', VIERNES: 'Vie', SABADO: 'Sáb' }
const HORAS      = Array.from({ length: 14 }, (_, i) => i + 7) // 7..20

const COLORES = [
    '#FCB814', '#3D7B93', '#81C99C', '#8781BD', '#F26649', '#636466',
    '#E8A0BF', '#B5D5C5', '#FFC300', '#DAF7A6', '#C0392B', '#2E86C1',
    '#8E44AD', '#16A085', '#D35400', '#2C3E50', '#27AE60', '#E74C3C'
]

function colorMateria(materiaId, mapaColores) {
    if (!mapaColores[materiaId]) {
        const idx = Object.keys(mapaColores).length % COLORES.length
        mapaColores[materiaId] = COLORES[idx]
    }
    return mapaColores[materiaId]
}

export default function Horario({ coordinacion, coordinaciones = [], onVolver }) {
    const allCoords = coordinaciones.length > 0 ? coordinaciones : [coordinacion]
    const [coordSel,   setCoordSel]   = useState(allCoords[0])
    const [grupos,     setGrupos]     = useState([])
    const [horarios,   setHorarios]   = useState([])
    const [carga,      setCarga]      = useState([])
    const [grupoSel,   setGrupoSel]   = useState(null)
    const [cargando,   setCargando]   = useState(true)
    const [vista,      setVista]      = useState('grupos') // 'grupos' | 'docentes'
    const [busqueda,   setBusqueda]   = useState('')

    const cargar = async () => {
        setCargando(true)
        try {
            const res = await axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/horario`)
            setGrupos(res.data.grupos)
            setHorarios(res.data.horarios)
            setCarga(res.data.carga)
            setGrupoSel(res.data.grupos[0] || null)
        } catch {
            setGrupos([]); setHorarios([]); setCarga([])
        } finally {
            setCargando(false)
        }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { cargar() }, [coordSel.id])

    // ── Helpers ──────────────────────────────────────────────────────────
    const mapaColores = {}

    // Obtener docente para materia+grupo desde carga académica
    const getDocente = (materiaId, grupoId) => {
        const rel = carga.find(c => c.materiaId === materiaId && c.grupoId === grupoId)
        return rel?.docente?.nombre || ''
    }

    // Horarios filtrados por grupo
    const horarioGrupo = (grupoId) =>
        horarios.filter(h => h.grupoId === grupoId)

    // Dado un grupo, día y hora, devuelve el slot que cubre esa hora (si existe)
    const getSlot = (grupoId, dia, hora) =>
        horarioGrupo(grupoId).find(h => h.dia === dia && h.horaInicio <= hora && hora < h.horaFin)

    // Es la primera hora de un bloque
    const esPrimeraHora = (grupoId, dia, hora) => {
        const slot = getSlot(grupoId, dia, hora)
        return slot ? slot.horaInicio === hora : false
    }

    // ── Vista por docente: agrupar horarios de todos los grupos ──────────
    const docentesUnicos = [...new Map(
        carga.map(c => [c.docenteId, c.docente])
    ).values()].sort((a, b) => a.nombre.localeCompare(b.nombre))

    const docentesFiltrados = busqueda
        ? docentesUnicos.filter(d => d.nombre.toLowerCase().includes(busqueda.toLowerCase()))
        : docentesUnicos

    // Para un docente, sus bloques del horario (de todos los grupos)
    const horariosDocente = (docenteId) => {
        const materiaIds = new Set(
            carga.filter(c => c.docenteId === docenteId).map(c => c.materiaId)
        )
        // Para cada materia del docente, buscar en horarios la combinación materia+grupo
        return horarios.filter(h => {
            if (!materiaIds.has(h.materiaId)) return false
            // Verificar que en ese grupo es este docente quien da esa materia
            const rel = carga.find(c => c.materiaId === h.materiaId && c.grupoId === h.grupoId && c.docenteId === docenteId)
            return !!rel
        })
    }

    const getSlotDocente = (docenteId, dia, hora) =>
        horariosDocente(docenteId).find(h => h.dia === dia && h.horaInicio <= hora && hora < h.horaFin)

    if (cargando) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📅 Horario generado</h2>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '0.5rem', padding: '0.2rem' }}>
                        <button onClick={() => setVista('grupos')}
                            style={{ padding: '0.3rem 0.8rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold',
                                backgroundColor: vista === 'grupos' ? 'white' : 'transparent',
                                color: vista === 'grupos' ? '#221F20' : '#221F20cc' }}>
                            👥 Por grupo
                        </button>
                        <button onClick={() => setVista('docentes')}
                            style={{ padding: '0.3rem 0.8rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold',
                                backgroundColor: vista === 'docentes' ? 'white' : 'transparent',
                                color: vista === 'docentes' ? '#221F20' : '#221F20cc' }}>
                            👨‍🏫 Por docente
                        </button>
                    </div>
                    <button onClick={onVolver}
                        style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                        ← Volver
                    </button>
                </div>
            </div>

            <PeriodoSelector coordinaciones={allCoords} coordSel={coordSel} onChange={c => setCoordSel(c)} />

            {horarios.length === 0 ? (
                <div style={{ padding: '3rem 2rem', textAlign: 'center' }}>
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: '2rem', maxWidth: '480px', margin: '0 auto' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>📅</div>
                        <h3 style={{ margin: '0 0 0.5rem' }}>Horario no generado</h3>
                        <p style={{ color: '#636466', fontSize: '0.85rem', margin: 0 }}>
                            El administrador aún no ha generado el horario para este periodo. Una vez generado aparecerá aquí.
                        </p>
                    </div>
                </div>
            ) : vista === 'grupos' ? (

                // ── Vista por grupo ──────────────────────────────────────────
                <div style={{ padding: '1.5rem 2rem' }}>

                    {/* Tabs de grupos */}
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                        {grupos.map(g => (
                            <button key={g.id} onClick={() => setGrupoSel(g)}
                                style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold',
                                    backgroundColor: grupoSel?.id === g.id ? '#221F20' : '#eee',
                                    color:           grupoSel?.id === g.id ? 'white'   : '#636466' }}>
                                {g.nombre}
                            </button>
                        ))}
                    </div>

                    {grupoSel && (
                        <>
                            <div style={{ fontSize: '0.78rem', color: '#636466', marginBottom: '0.75rem' }}>
                                {grupoSel.cuatrimestre
                                    ? `${grupoSel.cuatrimestre.numero}° cuatrimestre · ${grupoSel.turno === 'MATUTINO' ? '☀️ Matutino' : '🌙 Vespertino'}`
                                    : grupoSel.turno}
                            </div>

                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: '700px', backgroundColor: 'white', borderRadius: '0.75rem', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: '#221F20', color: 'white' }}>
                                            <th style={{ padding: '0.6rem 0.8rem', width: '60px', fontWeight: 'bold', fontSize: '0.78rem' }}>Hora</th>
                                            {DIAS.map(d => (
                                                <th key={d} style={{ padding: '0.6rem 0.4rem', fontSize: '0.78rem', fontWeight: 'bold', textAlign: 'center' }}>
                                                    {DIAS_LABEL[d]}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {HORAS.map(hora => (
                                            <tr key={hora} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                                <td style={{ padding: '0.3rem 0.8rem', fontSize: '0.72rem', color: '#636466', backgroundColor: '#fafafa', textAlign: 'center', fontWeight: 'bold' }}>
                                                    {hora}:00
                                                </td>
                                                {DIAS.map(dia => {
                                                    const slot = getSlot(grupoSel.id, dia, hora)
                                                    if (!slot) return (
                                                        <td key={dia} style={{ padding: '0.2rem', border: '1px solid #f0f0f0', height: '48px' }} />
                                                    )
                                                    if (!esPrimeraHora(grupoSel.id, dia, hora)) return null

                                                    const duracion  = slot.horaFin - slot.horaInicio
                                                    const color     = colorMateria(slot.materiaId, mapaColores)
                                                    const docente   = getDocente(slot.materiaId, grupoSel.id)
                                                    const salonLabel = slot.salon
                                                        ? (slot.salon.edificio ? `${slot.salon.edificio.nombre} — ${slot.salon.nombre}` : slot.salon.nombre)
                                                        : '—'

                                                    return (
                                                        <td key={dia} rowSpan={duracion}
                                                            style={{ padding: '0.3rem 0.4rem', border: '1px solid #f0f0f0', verticalAlign: 'top',
                                                                backgroundColor: color + '22', borderLeft: `3px solid ${color}` }}>
                                                            <div style={{ fontSize: '0.7rem', fontWeight: 'bold', color: '#221F20', lineHeight: 1.3 }}>
                                                                {slot.materia.nombre}
                                                            </div>
                                                            {docente && (
                                                                <div style={{ fontSize: '0.62rem', color: '#636466', marginTop: '0.2rem' }}>
                                                                    {docente.split(' ').slice(0, 2).join(' ')}
                                                                </div>
                                                            )}
                                                            <div style={{ fontSize: '0.6rem', color: '#888', marginTop: '0.15rem' }}>
                                                                📍 {salonLabel}
                                                            </div>
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>

            ) : (

                // ── Vista por docente ────────────────────────────────────────
                <div style={{ padding: '1.5rem 2rem' }}>

                    <input
                        placeholder="Buscar docente..."
                        value={busqueda}
                        onChange={e => setBusqueda(e.target.value)}
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: '1px solid #ccc', width: '280px', marginBottom: '1.5rem', fontFamily: 'monospace', fontSize: '0.85rem' }}
                    />

                    {docentesFiltrados.map(docente => {
                        const bloques = horariosDocente(docente.id)
                        if (bloques.length === 0) return null
                        const mapaColoresDoc = {}

                        return (
                            <div key={docente.id} style={{ backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 2px 4px rgba(0,0,0,0.08)', marginBottom: '1.5rem', overflow: 'hidden' }}>
                                <div style={{ backgroundColor: '#f9f9f9', padding: '0.6rem 1rem', borderBottom: '1px solid #eee', fontSize: '0.85rem', fontWeight: 'bold' }}>
                                    👨‍🏫 {docente.nombre}
                                </div>
                                <div style={{ overflowX: 'auto', padding: '0.5rem' }}>
                                    <table style={{ borderCollapse: 'collapse', minWidth: '600px', width: '100%' }}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#221F20', color: 'white' }}>
                                                <th style={{ padding: '0.4rem 0.6rem', width: '55px', fontSize: '0.72rem' }}>Hora</th>
                                                {DIAS.map(d => (
                                                    <th key={d} style={{ padding: '0.4rem 0.3rem', fontSize: '0.72rem', textAlign: 'center' }}>{DIAS_LABEL[d]}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {HORAS.map(hora => (
                                                <tr key={hora} style={{ borderBottom: '1px solid #f5f5f5' }}>
                                                    <td style={{ padding: '0.2rem 0.6rem', fontSize: '0.68rem', color: '#888', textAlign: 'center', backgroundColor: '#fafafa' }}>
                                                        {hora}:00
                                                    </td>
                                                    {DIAS.map(dia => {
                                                        const slot = getSlotDocente(docente.id, dia, hora)
                                                        if (!slot) return <td key={dia} style={{ border: '1px solid #f5f5f5', height: '40px' }} />
                                                        if (slot.horaInicio !== hora) return null

                                                        const duracion = slot.horaFin - slot.horaInicio
                                                        const color    = colorMateria(slot.materiaId, mapaColoresDoc)
                                                        const grupo    = grupos.find(g => g.id === slot.grupoId)
                                                        const salon    = slot.salon
                                                            ? (slot.salon.edificio ? `${slot.salon.nombre}` : slot.salon.nombre)
                                                            : '—'

                                                        return (
                                                            <td key={dia} rowSpan={duracion}
                                                                style={{ padding: '0.25rem 0.3rem', border: '1px solid #f5f5f5', verticalAlign: 'top',
                                                                    backgroundColor: color + '22', borderLeft: `3px solid ${color}` }}>
                                                                <div style={{ fontSize: '0.65rem', fontWeight: 'bold', lineHeight: 1.3 }}>
                                                                    {slot.materia.nombre}
                                                                </div>
                                                                <div style={{ fontSize: '0.6rem', color: '#636466' }}>
                                                                    {grupo?.nombre || ''} · {salon}
                                                                </div>
                                                            </td>
                                                        )
                                                    })}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
