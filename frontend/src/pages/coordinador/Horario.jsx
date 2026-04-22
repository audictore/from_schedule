import { useState, useEffect } from 'react'
import axios from 'axios'
import { PeriodoSelector } from '../../components/PeriodoSelector'

const DIAS       = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO']
const DIAS_LABEL = { LUNES: 'Lun', MARTES: 'Mar', MIERCOLES: 'Mié', JUEVES: 'Jue', VIERNES: 'Vie', SABADO: 'Sáb' }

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
    const [docenteSel, setDocenteSel] = useState(null)
    const [cargando,   setCargando]   = useState(true)
    const [vista,      setVista]      = useState('grupos')
    const [busqueda,   setBusqueda]   = useState('')
    const [hover,      setHover]      = useState(null)

    const cargar = async () => {
        setCargando(true)
        try {
            const res = await axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/horario`)
            setGrupos(res.data.grupos)
            setHorarios(res.data.horarios)
            setCarga(res.data.carga)
            setGrupoSel(res.data.grupos[0] || null)
            const primerDoc = [...new Map(res.data.carga.map(c => [c.docenteId, c.docente])).values()]
                .sort((a, b) => a.nombre.localeCompare(b.nombre))[0]
            setDocenteSel(primerDoc || null)
        } catch {
            setGrupos([]); setHorarios([]); setCarga([])
        } finally {
            setCargando(false)
        }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { cargar() }, [coordSel.id])

    const mapaColores = {}

    const getDocente = (materiaId, grupoId) => {
        const rel = carga.find(c => c.materiaId === materiaId && c.grupoId === grupoId)
        return rel?.docente?.nombre || ''
    }

    const horarioGrupo = (grupoId) => horarios.filter(h => h.grupoId === grupoId)

    const getSlot = (grupoId, dia, hora) =>
        horarioGrupo(grupoId).find(h => h.dia === dia && h.horaInicio <= hora && hora < h.horaFin)

    const esPrimeraHora = (grupoId, dia, hora) => {
        const slot = getSlot(grupoId, dia, hora)
        return slot ? slot.horaInicio === hora : false
    }

    const docentesUnicos = [...new Map(carga.map(c => [c.docenteId, c.docente])).values()]
        .sort((a, b) => a.nombre.localeCompare(b.nombre))

    const docentesFiltrados = busqueda
        ? docentesUnicos.filter(d => d.nombre.toLowerCase().includes(busqueda.toLowerCase()))
        : docentesUnicos

    const horariosDocente = (docenteId) => {
        const materiaIds = new Set(carga.filter(c => c.docenteId === docenteId).map(c => c.materiaId))
        return horarios.filter(h => {
            if (!materiaIds.has(h.materiaId)) return false
            const rel = carga.find(c => c.materiaId === h.materiaId && c.grupoId === h.grupoId && c.docenteId === docenteId)
            return !!rel
        })
    }

    const getSlotDocente = (docenteId, dia, hora) =>
        horariosDocente(docenteId).find(h => h.dia === dia && h.horaInicio <= hora && hora < h.horaFin)

    // ── Calcular rango de horas dinámico ─────────────────────────────────
    const horasVisibles = (slots) => {
        if (!slots.length) return Array.from({ length: 11 }, (_, i) => i + 7) // fallback 7..17
        const min = Math.min(...slots.map(s => s.horaInicio))
        const max = Math.max(...slots.map(s => s.horaFin))
        return Array.from({ length: max - min }, (_, i) => i + min)
    }

    if (cargando) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    // ── Estilos tabla que se ajusta al viewport ──────────────────────────
    const contenedorTabla = { flex: 1, minHeight: 0, display: 'flex' }
    const tablaStyle      = {
        borderCollapse: 'collapse',
        width: '100%', height: '100%',
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        overflow: 'hidden',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        tableLayout: 'fixed'
    }

    return (
        <div style={{ fontFamily: 'monospace', height: '100vh', backgroundColor: '#f5f5f5', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '0.4rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                <h2 style={{ margin: 0, fontSize: '1rem' }}>📅 Horario generado</h2>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '0.5rem', padding: '0.2rem' }}>
                        <button onClick={() => setVista('grupos')}
                            style={{ padding: '0.25rem 0.7rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold',
                                backgroundColor: vista === 'grupos' ? 'white' : 'transparent',
                                color: vista === 'grupos' ? '#221F20' : '#221F20cc' }}>
                            👥 Por grupo
                        </button>
                        <button onClick={() => setVista('docentes')}
                            style={{ padding: '0.25rem 0.7rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold',
                                backgroundColor: vista === 'docentes' ? 'white' : 'transparent',
                                color: vista === 'docentes' ? '#221F20' : '#221F20cc' }}>
                            👨‍🏫 Por docente
                        </button>
                    </div>
                    <button onClick={onVolver}
                        style={{ padding: '0.35rem 0.9rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                        ← Volver
                    </button>
                </div>
            </div>

            <div style={{ flexShrink: 0 }}>
                <PeriodoSelector coordinaciones={allCoords} coordSel={coordSel} onChange={c => setCoordSel(c)} />
            </div>

            {horarios.length === 0 ? (
                <div style={{ padding: '3rem 2rem', textAlign: 'center', flex: 1 }}>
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
                <div style={{ padding: '0.5rem 1rem 0.75rem', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>

                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginBottom: '0.35rem', flexShrink: 0 }}>
                        {grupos.map(g => (
                            <button key={g.id} onClick={() => setGrupoSel(g)}
                                style={{ padding: '0.22rem 0.65rem', fontSize: '0.72rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold',
                                    backgroundColor: grupoSel?.id === g.id ? '#221F20' : '#eee',
                                    color:           grupoSel?.id === g.id ? 'white'   : '#636466' }}>
                                {g.nombre}
                            </button>
                        ))}
                    </div>

                    {grupoSel && (() => {
                        const slotsDelGrupo = horarioGrupo(grupoSel.id)
                        const HRS = horasVisibles(slotsDelGrupo)
                        return (
                            <>
                                <div style={{ fontSize: '0.7rem', color: '#636466', marginBottom: '0.3rem', flexShrink: 0 }}>
                                    {grupoSel.cuatrimestre
                                        ? `${grupoSel.cuatrimestre.numero}° cuatrimestre · ${grupoSel.turno === 'MATUTINO' ? '☀️ Matutino' : '🌙 Vespertino'}`
                                        : grupoSel.turno}
                                </div>

                                <div style={contenedorTabla}>
                                    <table style={tablaStyle}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#221F20', color: 'white' }}>
                                                <th style={{ padding: '0.25rem 0.35rem', width: '42px', fontWeight: 'bold', fontSize: '0.65rem' }}>Hora</th>
                                                {DIAS.map(d => (
                                                    <th key={d} style={{ padding: '0.25rem 0.3rem', fontSize: '0.68rem', fontWeight: 'bold', textAlign: 'center',
                                                        backgroundColor: hover?.dia === d ? '#FCB814' : undefined,
                                                        color:           hover?.dia === d ? '#221F20' : undefined,
                                                        transition: 'background-color 0.15s' }}>
                                                        {DIAS_LABEL[d]}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {HRS.map(hora => {
                                                const enRango = hover && hora >= hover.horaInicio && hora < hover.horaFin
                                                return (
                                                    <tr key={hora} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                                        <td style={{ padding: '0.05rem 0.3rem', fontSize: '0.62rem', textAlign: 'center', fontWeight: 'bold',
                                                            backgroundColor: enRango ? '#FCB81433' : '#fafafa',
                                                            color:           enRango ? '#221F20'   : '#636466',
                                                            transition: 'background-color 0.15s' }}>
                                                            {hora}
                                                        </td>
                                                        {DIAS.map(dia => {
                                                            const slot = getSlot(grupoSel.id, dia, hora)
                                                            if (!slot) return (
                                                                <td key={dia} style={{ padding: 0, border: '1px solid #f0f0f0',
                                                                    backgroundColor: (hover?.dia === dia && enRango) ? '#FCB81415' : undefined }} />
                                                            )
                                                            if (!esPrimeraHora(grupoSel.id, dia, hora)) return null

                                                            const duracion   = slot.horaFin - slot.horaInicio
                                                            const color      = colorMateria(slot.materiaId, mapaColores)
                                                            const docente    = getDocente(slot.materiaId, grupoSel.id)
                                                            const salonLabel = slot.salon
                                                                ? (slot.salon.edificio ? `${slot.salon.edificio.nombre} — ${slot.salon.nombre}` : slot.salon.nombre)
                                                                : '—'
                                                            const esHover    = hover?.dia === dia && hover?.horaInicio === slot.horaInicio

                                                            return (
                                                                <td key={dia} rowSpan={duracion}
                                                                    onMouseEnter={() => setHover({ dia, horaInicio: slot.horaInicio, horaFin: slot.horaFin })}
                                                                    onMouseLeave={() => setHover(null)}
                                                                    style={{ padding: '0.15rem 0.3rem', border: '1px solid #f0f0f0', verticalAlign: 'top', position: 'relative', cursor: 'default',
                                                                        backgroundColor: esHover ? color + '55' : color + '22',
                                                                        borderLeft: `3px solid ${color}`,
                                                                        boxShadow: esHover ? `inset 0 0 0 1px ${color}` : undefined,
                                                                        transition: 'background-color 0.15s',
                                                                        overflow: 'hidden' }}>
                                                                    {esHover && (
                                                                        <div style={{ position: 'absolute', top: '-24px', left: '50%', transform: 'translateX(-50%)', zIndex: 10,
                                                                            backgroundColor: '#221F20', color: 'white', fontSize: '0.6rem', padding: '0.2rem 0.5rem',
                                                                            borderRadius: '0.3rem', whiteSpace: 'nowrap', pointerEvents: 'none',
                                                                            boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }}>
                                                                            {DIAS_LABEL[dia]} · {slot.horaInicio}:00 – {slot.horaFin}:00
                                                                        </div>
                                                                    )}
                                                                    <div style={{ fontSize: '0.62rem', fontWeight: 'bold', color: '#221F20', lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                        {slot.materia.nombre}
                                                                    </div>
                                                                    {docente && (
                                                                        <div style={{ fontSize: '0.55rem', color: '#636466', marginTop: '0.05rem', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                            {docente.split(' ').slice(0, 2).join(' ')}
                                                                        </div>
                                                                    )}
                                                                    <div style={{ fontSize: '0.54rem', color: '#888', marginTop: '0.05rem', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                        📍 {salonLabel}
                                                                    </div>
                                                                </td>
                                                            )
                                                        })}
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )
                    })()}
                </div>

            ) : (

                // ── Vista por docente ────────────────────────────────────────
                <div style={{ padding: '0.5rem 1rem 0.75rem', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>

                    <div style={{ marginBottom: '0.35rem', flexShrink: 0 }}>
                        <input
                            placeholder="Buscar docente..."
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                            style={{ padding: '0.25rem 0.55rem', borderRadius: '0.4rem', border: '1px solid #ccc', width: '220px', marginBottom: '0.3rem', fontFamily: 'monospace', fontSize: '0.72rem' }}
                        />
                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                            {docentesFiltrados.map(d => {
                                const activo = docenteSel?.id === d.id
                                return (
                                    <button key={d.id} onClick={() => setDocenteSel(d)}
                                        style={{ padding: '0.22rem 0.65rem', fontSize: '0.7rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold',
                                            backgroundColor: activo ? '#221F20' : '#eee',
                                            color:           activo ? 'white'   : '#636466' }}>
                                        {d.nombre.split(' ').slice(0, 2).join(' ')}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {docenteSel && (() => {
                        const mapaColoresDoc = {}
                        const slotsDoc = horariosDocente(docenteSel.id)
                        const HRS = horasVisibles(slotsDoc)
                        return (
                            <>
                                <div style={{ fontSize: '0.7rem', color: '#636466', marginBottom: '0.3rem', flexShrink: 0 }}>
                                    👨‍🏫 {docenteSel.nombre}
                                </div>

                                <div style={contenedorTabla}>
                                    <table style={tablaStyle}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#221F20', color: 'white' }}>
                                                <th style={{ padding: '0.25rem 0.35rem', width: '42px', fontWeight: 'bold', fontSize: '0.65rem' }}>Hora</th>
                                                {DIAS.map(d => (
                                                    <th key={d} style={{ padding: '0.25rem 0.3rem', fontSize: '0.68rem', fontWeight: 'bold', textAlign: 'center',
                                                        backgroundColor: hover?.dia === d ? '#FCB814' : undefined,
                                                        color:           hover?.dia === d ? '#221F20' : undefined,
                                                        transition: 'background-color 0.15s' }}>
                                                        {DIAS_LABEL[d]}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {HRS.map(hora => {
                                                const enRango = hover && hora >= hover.horaInicio && hora < hover.horaFin
                                                return (
                                                    <tr key={hora} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                                        <td style={{ padding: '0.05rem 0.3rem', fontSize: '0.62rem', textAlign: 'center', fontWeight: 'bold',
                                                            backgroundColor: enRango ? '#FCB81433' : '#fafafa',
                                                            color:           enRango ? '#221F20'   : '#636466',
                                                            transition: 'background-color 0.15s' }}>
                                                            {hora}
                                                        </td>
                                                        {DIAS.map(dia => {
                                                            const slot = getSlotDocente(docenteSel.id, dia, hora)
                                                            if (!slot) return (
                                                                <td key={dia} style={{ padding: 0, border: '1px solid #f0f0f0',
                                                                    backgroundColor: (hover?.dia === dia && enRango) ? '#FCB81415' : undefined }} />
                                                            )
                                                            if (slot.horaInicio !== hora) return null

                                                            const duracion   = slot.horaFin - slot.horaInicio
                                                            const color      = colorMateria(slot.materiaId, mapaColoresDoc)
                                                            const grupo      = grupos.find(g => g.id === slot.grupoId)
                                                            const salonLabel = slot.salon
                                                                ? (slot.salon.edificio ? `${slot.salon.edificio.nombre} — ${slot.salon.nombre}` : slot.salon.nombre)
                                                                : '—'
                                                            const esHover    = hover?.dia === dia && hover?.horaInicio === slot.horaInicio

                                                            return (
                                                                <td key={dia} rowSpan={duracion}
                                                                    onMouseEnter={() => setHover({ dia, horaInicio: slot.horaInicio, horaFin: slot.horaFin })}
                                                                    onMouseLeave={() => setHover(null)}
                                                                    style={{ padding: '0.15rem 0.3rem', border: '1px solid #f0f0f0', verticalAlign: 'top', position: 'relative', cursor: 'default',
                                                                        backgroundColor: esHover ? color + '55' : color + '22',
                                                                        borderLeft: `3px solid ${color}`,
                                                                        boxShadow: esHover ? `inset 0 0 0 1px ${color}` : undefined,
                                                                        transition: 'background-color 0.15s',
                                                                        overflow: 'hidden' }}>
                                                                    {esHover && (
                                                                        <div style={{ position: 'absolute', top: '-24px', left: '50%', transform: 'translateX(-50%)', zIndex: 10,
                                                                            backgroundColor: '#221F20', color: 'white', fontSize: '0.6rem', padding: '0.2rem 0.5rem',
                                                                            borderRadius: '0.3rem', whiteSpace: 'nowrap', pointerEvents: 'none',
                                                                            boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }}>
                                                                            {DIAS_LABEL[dia]} · {slot.horaInicio}:00 – {slot.horaFin}:00
                                                                        </div>
                                                                    )}
                                                                    <div style={{ fontSize: '0.62rem', fontWeight: 'bold', color: '#221F20', lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                        {slot.materia.nombre}
                                                                    </div>
                                                                    <div style={{ fontSize: '0.55rem', color: '#636466', marginTop: '0.05rem', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                        {grupo?.nombre || ''}
                                                                    </div>
                                                                    <div style={{ fontSize: '0.54rem', color: '#888', marginTop: '0.05rem', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                        📍 {salonLabel}
                                                                    </div>
                                                                </td>
                                                            )
                                                        })}
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )
                    })()}
                </div>
            )}
        </div>
    )
}
