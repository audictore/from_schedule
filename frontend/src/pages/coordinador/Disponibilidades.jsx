import { useState, useEffect } from 'react'
import axios from 'axios'
import { PeriodoSelector, BannerSoloLectura } from '../../components/PeriodoSelector'

const DIAS   = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const HORAS  = Array.from({ length: 15 }, (_, i) => i + 7)

const DIAS_LABEL = {
    lunes: 'Lun', martes: 'Mar', miercoles: 'Mié',
    jueves: 'Jue', viernes: 'Vie', sabado: 'Sáb'
}

const parsearDisp = (str) => {
    if (!str || str === '-') return []
    const horas = []
    String(str).split(' ').forEach(r => {
        const [i, f] = r.split('-').map(Number)
        for (let h = i; h < f; h++) horas.push(h)
    })
    return horas
}

const serializarDisp = (horas) => {
    if (!horas.length) return '-'
    const sorted = [...new Set(horas)].sort((a, b) => a - b)
    const rangos = []
    let inicio = sorted[0], prev = sorted[0]
    for (let i = 1; i < sorted.length; i++) {
        if (sorted[i] === prev + 1) { prev = sorted[i] }
        else { rangos.push(`${inicio}-${prev + 1}`); inicio = sorted[i]; prev = sorted[i] }
    }
    rangos.push(`${inicio}-${prev + 1}`)
    return rangos.join(' ')
}

export default function Disponibilidades({ coordinacion, coordinaciones = [], onVolver }) {
    const allCoords  = coordinaciones.length > 0 ? coordinaciones : [coordinacion]
    const [coordSel, setCoordSel] = useState(allCoords[0])
    const soloLectura = coordSel.estado !== 'ABIERTO'

    const [docentes,       setDocentes]       = useState([])
    const [docenteSel,     setDocenteSel]     = useState(null)
    const [disponibilidad, setDisponibilidad] = useState({})
    const [guardando,      setGuardando]      = useState(false)
    const [ok,             setOk]             = useState('')

    const cargar = async () => {
        const res = await axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/docentes`)
        setDocentes(res.data)
        setDocenteSel(null)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { cargar() }, [coordSel.id])

    const seleccionarDocente = (rel) => {
        setDocenteSel(rel)
        setOk('')
        const disp = rel.disponibilidad || {}
        const estado = {}
        DIAS.forEach(dia => { estado[dia] = parsearDisp(disp[dia]) })
        setDisponibilidad(estado)
    }

    const toggleHora = (dia, hora) => {
        if (soloLectura) return
        setDisponibilidad(prev => {
            const actual = prev[dia] || []
            const existe = actual.includes(hora)
            return { ...prev, [dia]: existe ? actual.filter(h => h !== hora) : [...actual, hora].sort((a, b) => a - b) }
        })
    }

    const toggleDia = (dia) => {
        if (soloLectura) return
        const actuales = disponibilidad[dia] || []
        if (actuales.length === HORAS.length) {
            setDisponibilidad(prev => ({ ...prev, [dia]: [] }))
        } else {
            setDisponibilidad(prev => ({ ...prev, [dia]: [...HORAS] }))
        }
    }

    const guardar = async () => {
        if (soloLectura) return
        setGuardando(true); setOk('')
        try {
            const disp = {}
            DIAS.forEach(dia => { disp[dia] = serializarDisp(disponibilidad[dia] || []) })
            await axios.put(
                `http://localhost:3000/api/coordinaciones/${coordSel.id}/docentes/${docenteSel.docenteId}/disponibilidad`,
                { disponibilidad: disp }
            )
            setOk('✔ Disponibilidad guardada')
            cargar()
        } catch {
            setOk('✗ Error al guardar')
        } finally {
            setGuardando(false)
        }
    }

    const tieneDisp = (rel) => {
        const d = rel.disponibilidad
        if (!d) return false
        return DIAS.some(dia => d[dia] && d[dia] !== '-')
    }

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📅 Disponibilidades</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <PeriodoSelector coordinaciones={allCoords} coordSel={coordSel} onChange={c => { setCoordSel(c); setOk('') }} />

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '280px 1fr', gap: '2rem' }}>

                {/* Lista de docentes */}
                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                        <strong>Docentes ({docentes.length})</strong>
                    </div>
                    {soloLectura && <BannerSoloLectura />}
                    {docentes.length === 0 && <p style={{ padding: '1rem 1.5rem', color: '#636466', fontSize: '0.85rem' }}>No hay docentes asignados.</p>}
                    {docentes.map(rel => (
                        <div key={rel.docenteId} onClick={() => seleccionarDocente(rel)}
                            style={{
                                padding: '0.75rem 1.5rem', borderBottom: '1px solid #f0f0f0', cursor: 'pointer',
                                backgroundColor: docenteSel?.docenteId === rel.docenteId ? '#FFF8E7' : 'white',
                                borderLeft: docenteSel?.docenteId === rel.docenteId ? '4px solid #FCB814' : '4px solid transparent'
                            }}>
                            <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{rel.docente.nombre}</div>
                            <div style={{ fontSize: '0.75rem', color: '#636466' }}>
                                {tieneDisp(rel) ? '✔ Con disponibilidad' : '⚠ Sin disponibilidad'}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Grilla de disponibilidad */}
                <div>
                    {!docenteSel && (
                        <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', textAlign: 'center', color: '#636466' }}>
                            Selecciona un docente para {soloLectura ? 'ver' : 'editar'} su disponibilidad
                        </div>
                    )}

                    {docenteSel && (
                        <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <strong>{docenteSel.docente.nombre}</strong>
                                    <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#636466' }}>
                                        {docenteSel.docente.tipo} — {docenteSel.docente.gradoAcademico}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    {ok && <span style={{ fontSize: '0.85rem', color: ok.includes('✔') ? 'green' : 'red' }}>{ok}</span>}
                                    {!soloLectura && (
                                        <button onClick={guardar} disabled={guardando}
                                            style={{ padding: '0.5rem 1.25rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                            {guardando ? 'Guardando...' : 'Guardar'}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div style={{ padding: '1rem 1.5rem', overflowX: 'auto' }}>
                                <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                                    <thead>
                                        <tr>
                                            <th style={{ padding: '0.5rem', fontSize: '0.8rem', textAlign: 'center', width: '50px' }}>Hora</th>
                                            {DIAS.map(dia => (
                                                <th key={dia} style={{ padding: '0.5rem', fontSize: '0.8rem', textAlign: 'center', cursor: soloLectura ? 'default' : 'pointer' }}
                                                    onClick={() => toggleDia(dia)}>
                                                    {DIAS_LABEL[dia]}
                                                    {!soloLectura && <div style={{ fontSize: '0.65rem', color: '#636466' }}>clic = todo</div>}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {HORAS.map(hora => (
                                            <tr key={hora}>
                                                <td style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', textAlign: 'center', color: '#636466', fontWeight: 'bold' }}>
                                                    {hora}:00
                                                </td>
                                                {DIAS.map(dia => {
                                                    const activa = (disponibilidad[dia] || []).includes(hora)
                                                    return (
                                                        <td key={dia} onClick={() => toggleHora(dia, hora)}
                                                            style={{ padding: '0.25rem', textAlign: 'center', cursor: soloLectura ? 'default' : 'pointer' }}>
                                                            <div style={{
                                                                width: '32px', height: '24px', margin: '0 auto',
                                                                backgroundColor: activa ? '#FCB814' : '#f0f0f0',
                                                                borderRadius: '4px',
                                                                border: activa ? '2px solid #e0a000' : '2px solid #ddd',
                                                                transition: 'all 0.1s'
                                                            }} />
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {!soloLectura && (
                                <div style={{ padding: '0.75rem 1.5rem', borderTop: '1px solid #eee', fontSize: '0.8rem', color: '#636466' }}>
                                    💡 Clic en una celda para marcar/desmarcar · Clic en el día para seleccionar todo el día
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
