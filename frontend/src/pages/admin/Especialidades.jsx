import { useState, useEffect } from 'react'
import axios from 'axios'

export default function Especialidades({ onVolver }) {
    const [especialidades, setEspecialidades] = useState([])
    const [nombre,         setNombre]         = useState('')
    const [editando,       setEditando]       = useState(null)
    const [error,          setError]          = useState('')

    const cargar = async () => {
        const res = await axios.get('http://localhost:3000/api/especialidades')
        setEspecialidades(res.data)
    }

    useEffect(() => { cargar() }, [])

    const guardar = async (e) => {
        e.preventDefault(); setError('')
        try {
            if (editando) {
                await axios.put(`http://localhost:3000/api/especialidades/${editando.id}`, { nombre })
            } else {
                await axios.post('http://localhost:3000/api/especialidades', { nombre })
            }
            setNombre(''); setEditando(null); cargar()
        } catch { setError('Error al guardar — verifica que no exista ya esa especialidad') }
    }

    const editar = (e) => { setEditando(e); setNombre(e.nombre) }
    const cancelar = () => { setEditando(null); setNombre(''); setError('') }

    const eliminar = async (id) => {
        if (!confirm('¿Eliminar esta especialidad?')) return
        try {
            await axios.delete(`http://localhost:3000/api/especialidades/${id}`)
            cargar()
        } catch { setError('Error al eliminar — puede estar en uso') }
    }

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>🎓 Especialidades</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>← Volver</button>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>{editando ? 'Editar especialidad' : 'Nueva especialidad'}</h3>
                    <form onSubmit={guardar}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Nombre *</label>
                            <input value={nombre} onChange={e => setNombre(e.target.value)}
                                placeholder="Ej: Contabilidad, Matemáticas, Derecho..."
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required />
                        </div>
                        {error && <p style={{ color: 'red', fontSize: '0.85rem' }}>{error}</p>}
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="submit" style={{ flex: 1, padding: '0.75rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                {editando ? 'Guardar cambios' : 'Agregar'}
                            </button>
                            {editando && <button type="button" onClick={cancelar} style={{ padding: '0.75rem 1rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>Cancelar</button>}
                        </div>
                    </form>
                </div>

                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                        <strong>Especialidades registradas ({especialidades.length})</strong>
                    </div>
                    {especialidades.length === 0 && <p style={{ padding: '1rem 1.5rem', color: '#636466' }}>No hay especialidades registradas.</p>}
                    {especialidades.map(e => (
                        <div key={e.id} style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{e.nombre}</strong>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button onClick={() => editar(e)} style={{ padding: '0.35rem 0.7rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>Editar</button>
                                <button onClick={() => eliminar(e.id)} style={{ padding: '0.35rem 0.7rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>Eliminar</button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}