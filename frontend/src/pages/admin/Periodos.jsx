import { useState, useEffect } from 'react'
import axios from 'axios'

const ESTADOS = ['CONFIGURACION', 'CAPTURA', 'EJECUCION', 'CONFLICTO', 'CERRADO']

const colorEstado = (estado) => ({
    CONFIGURACION: '#FCB814',
    CAPTURA:       '#3D7B93',
    EJECUCION:     '#8781BD',
    CONFLICTO:     '#F26649',
    CERRADO:       '#81C99C'
}[estado] || '#ccc')

const FORM_INICIAL = { nombre: '', fechaInicio: '', fechaFin: '' }

export default function Periodos({ onVolver }) {
    const [periodos,  setPeriodos]  = useState([])
    const [form,      setForm]      = useState(FORM_INICIAL)
    const [editando,  setEditando]  = useState(null)
    const [error,     setError]     = useState('')

    const cargar = async () => {
        const res = await axios.get('http://localhost:3000/api/periodos')
        setPeriodos(res.data)
    }

    useEffect(() => { cargar() }, [])

    const guardar = async (e) => {
        e.preventDefault()
        setError('')
        try {
            if (editando) {
                await axios.put(`http://localhost:3000/api/periodos/${editando.id}`, {
                    ...form, estado: editando.estado
                })
            } else {
                await axios.post('http://localhost:3000/api/periodos', form)
            }
            setForm(FORM_INICIAL)
            setEditando(null)
            cargar()
        } catch {
            setError('Error al guardar periodo')
        }
    }

    const editar = (p) => {
        setEditando(p)
        setForm({
            nombre:      p.nombre,
            fechaInicio: p.fechaInicio.substring(0, 10),
            fechaFin:    p.fechaFin.substring(0, 10)
        })
        window.scrollTo(0, 0)
    }

    const eliminar = async (id) => {
        if (!confirm('¿Eliminar este periodo?')) return
        try {
            await axios.delete(`http://localhost:3000/api/periodos/${id}`)
            cargar()
        } catch {
            setError('No se puede eliminar un periodo con coordinaciones activas')
        }
    }

    const cambiarEstado = async (id, estado) => {
        try {
            await axios.patch(`http://localhost:3000/api/periodos/${id}/estado`, { estado })
            cargar()
        } catch {
            setError('Error al cambiar estado')
        }
    }

    const cancelar = () => { setEditando(null); setForm(FORM_INICIAL); setError('') }

    const siguienteEstado = (estado) => {
        const idx = ESTADOS.indexOf(estado)
        return idx < ESTADOS.length - 1 ? ESTADOS[idx + 1] : null
    }

    const formatFecha = (fecha) =>
        fecha.substring(0, 10).split('-').reverse().join('/')

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📅 Periodos</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

                {/* Formulario */}
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>{editando ? 'Editar periodo' : 'Nuevo periodo'}</h3>
                    <form onSubmit={guardar}>

                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Nombre *</label>
                            <input
                                value={form.nombre}
                                onChange={e => setForm({ ...form, nombre: e.target.value })}
                                placeholder="Ej: Enero-Abril 2026"
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                required
                            />
                        </div>

                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Fecha de inicio *</label>
                            <input
                                type="date"
                                value={form.fechaInicio}
                                onChange={e => setForm({ ...form, fechaInicio: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                required
                            />
                        </div>

                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Fecha de fin *</label>
                            <input
                                type="date"
                                value={form.fechaFin}
                                onChange={e => setForm({ ...form, fechaFin: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                required
                            />
                        </div>

                        {error && <p style={{ color: 'red', fontSize: '0.85rem' }}>{error}</p>}

                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="submit" style={{ flex: 1, padding: '0.75rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                {editando ? 'Guardar cambios' : 'Crear periodo'}
                            </button>
                            {editando && (
                                <button type="button" onClick={cancelar} style={{ padding: '0.75rem 1rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Lista de periodos */}
                <div>
                    {periodos.length === 0 && (
                        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                            <p style={{ color: '#636466' }}>No hay periodos registrados aún.</p>
                        </div>
                    )}
                    {periodos.map(p => (
                        <div key={p.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem', padding: '1.25rem 1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                                        <strong style={{ fontSize: '1rem' }}>{p.nombre}</strong>
                                        <span style={{ fontSize: '0.75rem', backgroundColor: colorEstado(p.estado), padding: '0.2rem 0.5rem', borderRadius: '0.4rem', fontWeight: 'bold' }}>
                                            {p.estado}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#636466' }}>
                                        {formatFecha(p.fechaInicio)} — {formatFecha(p.fechaFin)}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                    {siguienteEstado(p.estado) && (
                                        <button
                                            onClick={() => cambiarEstado(p.id, siguienteEstado(p.estado))}
                                            style={{ padding: '0.4rem 0.8rem', backgroundColor: colorEstado(siguienteEstado(p.estado)), border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                            → {siguienteEstado(p.estado)}
                                        </button>
                                    )}
                                    <button onClick={() => editar(p)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                        Editar
                                    </button>
                                    <button onClick={() => eliminar(p.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}