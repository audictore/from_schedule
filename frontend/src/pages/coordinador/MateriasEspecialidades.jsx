import { useState, useEffect } from 'react'
import axios from 'axios'

export default function MateriasEspecialidades({ coordinacion, onVolver }) {
    const [cuatrimestres, setCuatrimestres] = useState([])
    const [materias,      setMaterias]      = useState({})
    const [espMateria,    setEspMateria]    = useState({})
    const [todasEsp,      setTodasEsp]      = useState([])
    const [expandido,     setExpandido]     = useState(null)
    const [expandidoMat,  setExpandidoMat]  = useState(null)
    const [formEsp,       setFormEsp]       = useState({ especialidadId: '', prioridad: 1 })
    const [error,         setError]         = useState('')

    const cargar = async () => {
        const [c, e] = await Promise.all([
            axios.get(`http://localhost:3000/api/programas/${coordinacion.programaId}/cuatrimestres`),
            axios.get('http://localhost:3000/api/especialidades')
        ])
        setCuatrimestres(c.data)
        setTodasEsp(e.data)
    }

    useEffect(() => { cargar() }, [])

    const cargarMaterias = async (cuatrimestreId) => {
        const res = await axios.get(`http://localhost:3000/api/programas/cuatrimestres/${cuatrimestreId}/materias`)
        setMaterias(prev => ({ ...prev, [cuatrimestreId]: res.data }))
    }

    const cargarEsp = async (materiaId) => {
        const res = await axios.get(`http://localhost:3000/api/especialidades/materia/${materiaId}`)
        setEspMateria(prev => ({ ...prev, [materiaId]: res.data }))
    }

    const toggleCuatri = (id) => {
        if (expandido === id) setExpandido(null)
        else { setExpandido(id); cargarMaterias(id) }
    }

    const toggleMateria = (id) => {
        if (expandidoMat === id) setExpandidoMat(null)
        else { setExpandidoMat(id); cargarEsp(id) }
    }

    const agregarEsp = async (materiaId) => {
        if (!formEsp.especialidadId) return
        setError('')
        try {
            await axios.post(`http://localhost:3000/api/especialidades/materia/${materiaId}`, formEsp)
            setFormEsp({ especialidadId: '', prioridad: 1 })
            cargarEsp(materiaId)
        } catch { setError('Error al agregar — puede que ya exista esa especialidad en esta materia') }
    }

    const quitarEsp = async (materiaId, especialidadId) => {
        try {
            await axios.delete(`http://localhost:3000/api/especialidades/materia/${materiaId}/${especialidadId}`)
            cargarEsp(materiaId)
        } catch { setError('Error al quitar especialidad') }
    }

    const editarPrioridad = async (materiaId, especialidadId, prioridad) => {
        try {
            await axios.put(`http://localhost:3000/api/especialidades/materia/${materiaId}/${especialidadId}`, { prioridad })
            cargarEsp(materiaId)
        } catch { setError('Error al editar prioridad') }
    }

    const colorCiclo = (ciclo) => ({ BASE: '#3D7B93', TSU: '#FCB814', FORMACION_FINAL: '#81C99C' }[ciclo] || '#ccc')

    const toggleMismoHorario = async (m) => {
        const nuevo = !m.mismoHorario
        try {
            await axios.patch(`http://localhost:3000/api/programas/materias/${m.id}/mismo-horario`, { mismoHorario: nuevo })
            // actualizar local sin recargar todo
            setMaterias(prev => {
                const updated = { ...prev }
                for (const key of Object.keys(updated)) {
                    updated[key] = updated[key].map(mat => mat.id === m.id ? { ...mat, mismoHorario: nuevo } : mat)
                }
                return updated
            })
        } catch { setError('Error al cambiar mismo horario') }
    }

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📚 Materias y especialidades</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>← Volver</button>
            </div>

            <div style={{ padding: '2rem' }}>
                <div style={{ backgroundColor: 'white', padding: '1rem 1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1.5rem', fontSize: '0.85rem', color: '#636466' }}>
                    💡 Asigna especialidades a cada materia para que el sistema pueda sugerir automáticamente qué docentes pueden impartirla.
                </div>

                {error && <p style={{ color: 'red', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

                {cuatrimestres.length === 0 && (
                    <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', textAlign: 'center', color: '#636466' }}>
                        No hay cuatrimestres registrados para este programa.
                    </div>
                )}

                {cuatrimestres.map(c => (
                    <div key={c.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>
                        <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => toggleCuatri(c.id)}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <strong>{c.numero}° cuatrimestre</strong>
                                <span style={{ fontSize: '0.75rem', backgroundColor: colorCiclo(c.ciclo), padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>{c.ciclo}</span>
                                {c.tsu && <span style={{ fontSize: '0.75rem', backgroundColor: '#eee', padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>{c.tsu}</span>}
                                <span style={{ fontSize: '0.75rem', color: '#636466' }}>({(materias[c.id] || []).length} materias)</span>
                            </div>
                            <span style={{ fontSize: '0.85rem', color: '#636466' }}>{expandido === c.id ? '▲' : '▼'}</span>
                        </div>

                        {expandido === c.id && (
                            <div style={{ borderTop: '1px solid #eee' }}>
                                {(materias[c.id] || []).length === 0 && (
                                    <p style={{ padding: '1rem 1.5rem', color: '#636466', fontSize: '0.85rem' }}>Sin materias registradas.</p>
                                )}
                                {(materias[c.id] || []).map(m => (
                                    <div key={m.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                        <div style={{ padding: '0.75rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{m.nombre}</span>
                                                <span style={{ fontSize: '0.75rem', backgroundColor: '#eee', padding: '0.15rem 0.4rem', borderRadius: '0.3rem' }}>{m.horasSemanales}h</span>
                                                {m.esTutoria && <span style={{ fontSize: '0.75rem', backgroundColor: '#81C99C', padding: '0.15rem 0.4rem', borderRadius: '0.3rem' }}>Tutoría</span>}
                                                {m.esIngles && <span style={{ fontSize: '0.75rem', backgroundColor: '#3D7B93', color: 'white', padding: '0.15rem 0.4rem', borderRadius: '0.3rem' }}>Inglés</span>}
                                                <button
                                                    title="Mismo horario para todos los grupos del mismo grado"
                                                    onClick={e => { e.stopPropagation(); toggleMismoHorario(m) }}
                                                    style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem', borderRadius: '0.3rem', border: 'none', cursor: 'pointer', fontWeight: 'bold',
                                                        backgroundColor: m.mismoHorario ? '#8781BD' : '#eee',
                                                        color:           m.mismoHorario ? 'white'   : '#636466' }}>
                                                    🔗 {m.mismoHorario ? 'Mismo horario' : 'Horario libre'}
                                                </button>
                                                {(espMateria[m.id] || []).map(e => (
                                                    <span key={e.especialidadId} style={{ fontSize: '0.72rem', backgroundColor: '#F26649', color: 'white', padding: '0.15rem 0.4rem', borderRadius: '0.3rem' }}>
                                                        P{e.prioridad}: {e.especialidad.nombre}
                                                    </span>
                                                ))}
                                            </div>
                                            <button onClick={() => toggleMateria(m.id)}
                                                style={{ padding: '0.3rem 0.7rem', backgroundColor: '#8781BD', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.78rem' }}>
                                                {expandidoMat === m.id ? 'Cerrar' : 'Especialidades'}
                                            </button>
                                        </div>

                                        {expandidoMat === m.id && (
                                            <div style={{ padding: '0.75rem 1.5rem', backgroundColor: '#fafafa', borderTop: '1px solid #eee' }}>
                                                {(espMateria[m.id] || []).length === 0 && (
                                                    <p style={{ fontSize: '0.8rem', color: '#636466', margin: '0 0 0.5rem' }}>Sin especialidades asignadas.</p>
                                                )}
                                                {(espMateria[m.id] || []).map(e => (
                                                    <div key={e.especialidadId} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0', borderBottom: '1px solid #eee', fontSize: '0.82rem' }}>
                                                        <span style={{ flex: 1 }}>{e.especialidad.nombre}</span>
                                                        <span style={{ fontSize: '0.75rem', color: '#636466' }}>Prioridad:</span>
                                                        <input type="number" min="1" max="5" defaultValue={e.prioridad}
                                                            onBlur={async (ev) => {
                                                                const nueva = parseInt(ev.target.value)
                                                                if (nueva !== e.prioridad) await editarPrioridad(m.id, e.especialidadId, nueva)
                                                            }}
                                                            style={{ width: '45px', padding: '0.2rem', borderRadius: '0.3rem', border: '1px solid #ccc', fontSize: '0.78rem', textAlign: 'center' }} />
                                                        <button onClick={() => quitarEsp(m.id, e.especialidadId)}
                                                            style={{ padding: '0.2rem 0.5rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.3rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                            Quitar
                                                        </button>
                                                    </div>
                                                ))}

                                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '0.5rem', marginTop: '0.75rem', alignItems: 'end' }}>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>Especialidad</label>
                                                        <select value={formEsp.especialidadId} onChange={e => setFormEsp({ ...formEsp, especialidadId: e.target.value })}
                                                            style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.82rem' }}>
                                                            <option value="">Seleccionar...</option>
                                                            {todasEsp
                                                                .filter(e => !(espMateria[m.id] || []).some(ea => ea.especialidadId === e.id))
                                                                .map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)
                                                            }
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>Prioridad</label>
                                                        <input type="number" min="1" max="5" value={formEsp.prioridad}
                                                            onChange={e => setFormEsp({ ...formEsp, prioridad: e.target.value })}
                                                            style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.82rem', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <button onClick={() => agregarEsp(m.id)}
                                                        style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.82rem' }}>
                                                        + Agregar
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}