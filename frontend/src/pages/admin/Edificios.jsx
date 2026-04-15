import { useState, useEffect } from 'react'
import axios from 'axios'

const TIPOS_SALON = ['NORMAL', 'MULTIMEDIA', 'MULTIUSOS']

export default function Edificios({ onVolver }) {
    const [edificios,      setEdificios]      = useState([])
    const [nombreEdificio, setNombreEdificio] = useState('')
    const [expandido,      setExpandido]      = useState(null)
    const [nuevoSalon,     setNuevoSalon]     = useState({ nombre: '', tipo: 'NORMAL', capacidad: 35 })
    const [editEdificio,   setEditEdificio]   = useState(null)
    const [editSalon,      setEditSalon]      = useState(null)
    const [error,          setError]          = useState('')

    const cargar = async () => {
        const res = await axios.get('http://localhost:3000/api/edificios')
        setEdificios(res.data)
    }

    useEffect(() => { cargar() }, [])

    const agregarEdificio = async (e) => {
        e.preventDefault()
        setError('')
        try {
            await axios.post('http://localhost:3000/api/edificios', { nombre: nombreEdificio })
            setNombreEdificio('')
            cargar()
        } catch { setError('Error al agregar edificio') }
    }

    const guardarEdificio = async (e) => {
        e.preventDefault()
        try {
            await axios.put(`http://localhost:3000/api/edificios/${editEdificio.id}`, { nombre: editEdificio.nombre })
            setEditEdificio(null)
            cargar()
        } catch { setError('Error al editar edificio') }
    }

    const eliminarEdificio = async (id) => {
        if (!confirm('¿Eliminar este edificio y todos sus salones?')) return
        await axios.delete(`http://localhost:3000/api/edificios/${id}`)
        cargar()
    }

    const agregarSalon = async (edificioId) => {
        try {
            await axios.post(`http://localhost:3000/api/edificios/${edificioId}/salones`, nuevoSalon)
            setNuevoSalon({ nombre: '', tipo: 'NORMAL', capacidad: 35 })
            cargar()
        } catch { setError('Error al agregar salón') }
    }

    const guardarSalon = async (e) => {
        e.preventDefault()
        try {
            await axios.put(`http://localhost:3000/api/edificios/salones/${editSalon.id}`, {
                nombre:    editSalon.nombre,
                tipo:      editSalon.tipo,
                capacidad: editSalon.capacidad
            })
            setEditSalon(null)
            cargar()
        } catch { setError('Error al editar salón') }
    }

    const eliminarSalon = async (id) => {
        if (!confirm('¿Eliminar este salón?')) return
        await axios.delete(`http://localhost:3000/api/edificios/salones/${id}`)
        cargar()
    }

    const colorTipo = (tipo) => ({
        NORMAL:     '#FCB814',
        MULTIMEDIA: '#3D7B93',
        MULTIUSOS:  '#81C99C'
    }[tipo] || '#ccc')

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>🏢 Edificios y salones</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

                {/* Formulario nuevo edificio */}
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>Nuevo edificio</h3>
                    <form onSubmit={agregarEdificio}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem' }}>Nombre</label>
                            <input
                                value={nombreEdificio}
                                onChange={e => setNombreEdificio(e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        {error && <p style={{ color: 'red' }}>{error}</p>}
                        <button type="submit" style={{ width: '100%', padding: '0.75rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                            Agregar edificio
                        </button>
                    </form>
                </div>

                {/* Lista de edificios */}
                <div>
                    {edificios.length === 0 && (
                        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                            <p style={{ color: '#636466' }}>No hay edificios registrados aún.</p>
                        </div>
                    )}
                    {edificios.map(ed => (
                        <div key={ed.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>

                            {/* Header edificio */}
                            {editEdificio?.id === ed.id ? (
                                <form onSubmit={guardarEdificio} style={{ padding: '1rem 1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <input
                                        value={editEdificio.nombre}
                                        onChange={e => setEditEdificio({ ...editEdificio, nombre: e.target.value })}
                                        style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                        required
                                    />
                                    <button type="submit" style={{ padding: '0.4rem 0.8rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                        Guardar
                                    </button>
                                    <button type="button" onClick={() => setEditEdificio(null)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                        Cancelar
                                    </button>
                                </form>
                            ) : (
                                <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: expandido === ed.id ? '1px solid #eee' : 'none' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <strong>{ed.nombre}</strong>
                                        <span style={{ color: '#636466', fontSize: '0.85rem' }}>{ed.salones.length} salones</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={() => setExpandido(expandido === ed.id ? null : ed.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                            {expandido === ed.id ? 'Cerrar' : 'Ver salones'}
                                        </button>
                                        <button onClick={() => setEditEdificio({ id: ed.id, nombre: ed.nombre })} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                            Editar
                                        </button>
                                        <button onClick={() => eliminarEdificio(ed.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                            Eliminar
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Salones del edificio */}
                            {expandido === ed.id && (
                                <div style={{ padding: '1rem 1.5rem' }}>

                                    {ed.salones.length === 0 && <p style={{ color: '#636466' }}>Sin salones aún.</p>}
                                    {ed.salones.map(s => (
                                        <div key={s.id}>
                                            {editSalon?.id === s.id ? (
                                                <form onSubmit={guardarSalon} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto auto', gap: '0.5rem', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #f0f0f0' }}>
                                                    <input
                                                        value={editSalon.nombre}
                                                        onChange={e => setEditSalon({ ...editSalon, nombre: e.target.value })}
                                                        style={{ padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                                        required
                                                    />
                                                    <select
                                                        value={editSalon.tipo}
                                                        onChange={e => setEditSalon({ ...editSalon, tipo: e.target.value })}
                                                        style={{ padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                                    >
                                                        {TIPOS_SALON.map(t => <option key={t} value={t}>{t}</option>)}
                                                    </select>
                                                    <select
                                                        value={editSalon.capacidad}
                                                        onChange={e => setEditSalon({ ...editSalon, capacidad: parseInt(e.target.value) })}
                                                        style={{ padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                                    >
                                                        <option value={35}>Aula chica (35)</option>
                                                        <option value={40}>Aula grande (40)</option>
                                                    </select>
                                                    <button type="submit" style={{ padding: '0.4rem 0.8rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                                        Guardar
                                                    </button>
                                                    <button type="button" onClick={() => setEditSalon(null)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                                        Cancelar
                                                    </button>
                                                </form>
                                            ) : (
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #f0f0f0' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <span>{s.nombre}</span>
                                                        <span style={{ fontSize: '0.75rem', backgroundColor: colorTipo(s.tipo), padding: '0.2rem 0.5rem', borderRadius: '0.5rem' }}>{s.tipo}</span>
                                                        <span style={{ fontSize: '0.85rem', color: '#636466' }}>
                                                            {s.capacidad === 40 ? 'Aula grande' : 'Aula chica'}
                                                        </span>
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                        <button onClick={() => setEditSalon({ id: s.id, nombre: s.nombre, tipo: s.tipo, capacidad: s.capacidad })} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                                            Editar
                                                        </button>
                                                        <button onClick={() => eliminarSalon(s.id)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                                            Eliminar
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {/* Agregar salón */}
                                    <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: '#f9f9f9', borderRadius: '0.5rem' }}>
                                        <strong style={{ display: 'block', marginBottom: '0.75rem' }}>Agregar salón</strong>
                                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '0.5rem', alignItems: 'end' }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Nombre</label>
                                                <input
                                                    value={nuevoSalon.nombre}
                                                    onChange={e => setNuevoSalon({ ...nuevoSalon, nombre: e.target.value })}
                                                    style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Tipo</label>
                                                <select
                                                    value={nuevoSalon.tipo}
                                                    onChange={e => setNuevoSalon({ ...nuevoSalon, tipo: e.target.value })}
                                                    style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                                >
                                                    {TIPOS_SALON.map(t => <option key={t} value={t}>{t}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Capacidad</label>
                                                <select
                                                    value={nuevoSalon.capacidad}
                                                    onChange={e => setNuevoSalon({ ...nuevoSalon, capacidad: parseInt(e.target.value) })}
                                                    style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                                >
                                                    <option value={35}>Aula chica (35)</option>
                                                    <option value={40}>Aula grande (40)</option>
                                                </select>
                                            </div>
                                            <button onClick={() => agregarSalon(ed.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                                Agregar
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}