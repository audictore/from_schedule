import { useState, useEffect } from 'react'
import axios from 'axios'

const TURNOS = ['MATUTINO', 'VESPERTINO']
const FORM_INICIAL = { nombre: '', turno: 'MATUTINO', cantidadAlumnos: 35, cuatrimestreId: '' }

export default function Grupos({ coordinacion, onVolver }) {
    const [grupos,          setGrupos]          = useState([])
    const [cuatrimestres,   setCuatrimestres]   = useState([])
    const [form,            setForm]            = useState(FORM_INICIAL)
    const [editando,        setEditando]        = useState(null)
    const [error,           setError]           = useState('')

    const cargar = async () => {
        const [g, c] = await Promise.all([
            axios.get(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/grupos`),
            axios.get(`http://localhost:3000/api/programas/${coordinacion.programaId}/cuatrimestres`)
        ])
        setGrupos(g.data)
        setCuatrimestres(c.data)
    }

    useEffect(() => { cargar() }, [])

    const guardar = async (e) => {
        e.preventDefault()
        setError('')
        try {
            if (editando) {
                await axios.put(`http://localhost:3000/api/coordinaciones/grupos/${editando.id}`, {
                    nombre:          form.nombre,
                    turno:           form.turno,
                    cantidadAlumnos: form.cantidadAlumnos
                })
            } else {
                await axios.post(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/grupos`, form)
            }
            setForm(FORM_INICIAL)
            setEditando(null)
            cargar()
        } catch {
            setError('Error al guardar grupo')
        }
    }

    const editar = (g) => {
        setEditando(g)
        setForm({
            nombre:          g.nombre,
            turno:           g.turno,
            cantidadAlumnos: g.cantidadAlumnos,
            cuatrimestreId:  g.cuatrimestreId
        })
        window.scrollTo(0, 0)
    }

    const eliminar = async (id) => {
        if (!confirm('¿Eliminar este grupo?')) return
        try {
            await axios.delete(`http://localhost:3000/api/coordinaciones/grupos/${id}`)
            cargar()
        } catch {
            setError('Error al eliminar grupo')
        }
    }

    const cancelar = () => { setEditando(null); setForm(FORM_INICIAL); setError('') }

    const colorTurno = (turno) => turno === 'MATUTINO' ? '#FCB814' : '#8781BD'

    const nombreCuatrimestre = (id) => {
        const c = cuatrimestres.find(c => c.id === id)
        if (!c) return ''
        return `${c.numero}° ${c.ciclo !== 'BASE' && c.ciclo !== 'FORMACION_FINAL' ? `(${c.tsu || c.ciclo})` : `(${c.ciclo})`}`
    }

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>👥 Grupos</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

                {/* Formulario */}
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>{editando ? 'Editar grupo' : 'Nuevo grupo'}</h3>
                    <form onSubmit={guardar}>

                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Nombre *</label>
                            <input
                                value={form.nombre}
                                onChange={e => setForm({ ...form, nombre: e.target.value })}
                                placeholder="Ej: LAD_1_A"
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                required
                            />
                        </div>

                        {!editando && (
                            <div style={{ marginBottom: '0.75rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Cuatrimestre *</label>
                                <select
                                    value={form.cuatrimestreId}
                                    onChange={e => setForm({ ...form, cuatrimestreId: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                    required
                                >
                                    <option value="">Seleccionar...</option>
                                    {cuatrimestres.map(c => (
                                        <option key={c.id} value={c.id}>
                                            {c.numero}° cuatrimestre — {c.ciclo} {c.tsu ? `(${c.tsu})` : ''}
                                        </option>
                                    ))}
                                </select>
                                {cuatrimestres.length === 0 && (
                                    <p style={{ color: '#F26649', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                                        No hay cuatrimestres registrados para este programa.
                                    </p>
                                )}
                            </div>
                        )}

                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Turno *</label>
                            <select
                                value={form.turno}
                                onChange={e => setForm({ ...form, turno: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                            >
                                {TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>

                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Cantidad de alumnos *</label>
                            <select
                                value={form.cantidadAlumnos}
                                onChange={e => setForm({ ...form, cantidadAlumnos: parseInt(e.target.value) })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                            >
                                <option value={35}>Grupo chico (35 alumnos)</option>
                                <option value={40}>Grupo grande (40 alumnos)</option>
                            </select>
                        </div>

                        {error && <p style={{ color: 'red', fontSize: '0.85rem' }}>{error}</p>}

                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="submit" style={{ flex: 1, padding: '0.75rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                {editando ? 'Guardar cambios' : 'Agregar grupo'}
                            </button>
                            {editando && (
                                <button type="button" onClick={cancelar} style={{ padding: '0.75rem 1rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Lista de grupos */}
                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                        <strong>Grupos registrados ({grupos.length})</strong>
                    </div>
                    {grupos.length === 0 && (
                        <p style={{ padding: '1rem 1.5rem', color: '#636466' }}>No hay grupos registrados aún.</p>
                    )}
                    {grupos.map(g => (
                        <div key={g.id} style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                                    <strong>{g.nombre}</strong>
                                    <span style={{ fontSize: '0.75rem', backgroundColor: colorTurno(g.turno), padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>
                                        {g.turno}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', backgroundColor: '#eee', padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>
                                        {g.cantidadAlumnos === 40 ? 'Grupo grande' : 'Grupo chico'}
                                    </span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#636466' }}>
                                    {nombreCuatrimestre(g.cuatrimestreId)}
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button onClick={() => editar(g)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                    Editar
                                </button>
                                <button onClick={() => eliminar(g.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                    Eliminar
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}