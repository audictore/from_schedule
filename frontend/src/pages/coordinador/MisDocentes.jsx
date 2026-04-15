import { useState, useEffect } from 'react'
import axios from 'axios'
import { PeriodoSelector, BannerSoloLectura } from '../../components/PeriodoSelector'

const colorTipo = (tipo) => ({
    PA:             '#FCB814',
    PTC:            '#3D7B93',
    ADMINISTRATIVO: '#8781BD',
    COORDINADOR:    '#81C99C'
}[tipo] || '#ccc')

export default function MisDocentes({ coordinacion, coordinaciones = [], onVolver, onEditarPerfil }) {
    const allCoords  = coordinaciones.length > 0 ? coordinaciones : [coordinacion]
    const [coordSel, setCoordSel] = useState(allCoords[0])
    const soloLectura = coordSel.estado !== 'ABIERTO'

    const [docentesAsignados, setDocentesAsignados] = useState([])
    const [todosDocentes,     setTodosDocentes]     = useState([])
    const [busqueda,          setBusqueda]          = useState('')
    const [error,             setError]             = useState('')

    const cargar = async () => {
        const [asig, todos] = await Promise.all([
            axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/docentes`),
            axios.get('http://localhost:3000/api/docentes')
        ])
        setDocentesAsignados(asig.data)
        setTodosDocentes(todos.data)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { cargar() }, [coordSel.id])

    const agregar = async (docenteId) => {
        setError('')
        try {
            await axios.post(`http://localhost:3000/api/coordinaciones/${coordSel.id}/docentes`, { docenteId })
            cargar()
        } catch {
            setError('Error al agregar docente')
        }
    }

    const quitar = async (docenteId) => {
        if (!confirm('¿Quitar este docente de la coordinación?')) return
        try {
            await axios.delete(`http://localhost:3000/api/coordinaciones/${coordSel.id}/docentes/${docenteId}`)
            cargar()
        } catch {
            setError('Error al quitar docente')
        }
    }

    const idsAsignados = new Set(docentesAsignados.map(d => d.docenteId))
    const docentesDisponibles = todosDocentes.filter(d =>
        !idsAsignados.has(d.id) &&
        (d.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        (d.especialidad || '').toLowerCase().includes(busqueda.toLowerCase()))
    )

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>👨‍🏫 Mis docentes</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <PeriodoSelector coordinaciones={allCoords} coordSel={coordSel} onChange={setCoordSel} />

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: soloLectura ? '1fr' : '1fr 1fr', gap: '2rem' }}>

                {/* Docentes asignados */}
                <div>
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                            <strong>Docentes en mi coordinación ({docentesAsignados.length})</strong>
                        </div>
                        {soloLectura && <BannerSoloLectura />}
                        {docentesAsignados.length === 0 && <p style={{ padding: '1rem 1.5rem', color: '#636466' }}>No hay docentes asignados.</p>}
                        {docentesAsignados.map(rel => (
                            <div key={rel.docenteId} style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                                        <strong style={{ fontSize: '0.9rem' }}>{rel.docente.nombre}</strong>
                                        <span style={{ fontSize: '0.7rem', backgroundColor: colorTipo(rel.docente.tipo), padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>{rel.docente.tipo}</span>
                                        {rel.docente.sindicalizado && <span style={{ fontSize: '0.7rem', backgroundColor: '#F26649', color: 'white', padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>Sind.</span>}
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: '#636466' }}>
                                        {rel.docente.gradoAcademico} {rel.docente.especialidad ? `· ${rel.docente.especialidad}` : ''}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.4rem' }}>
                                    <button onClick={() => onEditarPerfil && onEditarPerfil({ ...rel.docente, id: rel.docenteId })}
                                        style={{ padding: '0.35rem 0.7rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                        ✏️ Perfil
                                    </button>
                                    {!soloLectura && (
                                        <button onClick={() => quitar(rel.docenteId)}
                                            style={{ padding: '0.35rem 0.7rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                            Quitar
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Catálogo — solo en modo edición */}
                {!soloLectura && (
                    <div>
                        <div style={{ backgroundColor: 'white', padding: '1rem 1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>
                            <input placeholder="Buscar docente por nombre o especialidad..."
                                value={busqueda} onChange={e => setBusqueda(e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                        </div>
                        <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                                <strong>Catálogo ({docentesDisponibles.length})</strong>
                            </div>
                            {error && <p style={{ padding: '0.5rem 1.5rem', color: 'red', fontSize: '0.85rem' }}>{error}</p>}
                            {docentesDisponibles.length === 0 && <p style={{ padding: '1rem 1.5rem', color: '#636466' }}>No hay docentes disponibles.</p>}
                            {docentesDisponibles.map(d => (
                                <div key={d.id} style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                                            <strong style={{ fontSize: '0.9rem' }}>{d.nombre}</strong>
                                            <span style={{ fontSize: '0.7rem', backgroundColor: colorTipo(d.tipo), padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>{d.tipo}</span>
                                            {d.sindicalizado && <span style={{ fontSize: '0.7rem', backgroundColor: '#F26649', color: 'white', padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>Sind.</span>}
                                        </div>
                                        <div style={{ fontSize: '0.78rem', color: '#636466' }}>
                                            {d.gradoAcademico} {d.especialidad ? `· ${d.especialidad}` : ''}
                                        </div>
                                    </div>
                                    <button onClick={() => agregar(d.id)}
                                        style={{ padding: '0.35rem 0.7rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                        + Agregar
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
