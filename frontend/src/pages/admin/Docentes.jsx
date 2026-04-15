import { useState, useEffect } from 'react'
import axios from 'axios'

const TIPOS  = ['PA', 'PTC', 'ADMINISTRATIVO', 'COORDINADOR']
const GRADOS = ['LICENCIATURA', 'MAESTRIA', 'DOCTORADO']
const FORM_INICIAL = {
    nombre: '', email: '', tipo: 'PA', sindicalizado: false,
    horasMinSindicato: '', gradoAcademico: 'LICENCIATURA', especialidad: ''
}

const colorTipo = (tipo) => ({
    PA:             '#FCB814',
    PTC:            '#3D7B93',
    ADMINISTRATIVO: '#8781BD',
    COORDINADOR:    '#81C99C'
}[tipo] || '#ccc')

export default function Docentes({ onVolver }) {
    const [docentes,         setDocentes]         = useState([])
    const [form,             setForm]             = useState(FORM_INICIAL)
    const [editando,         setEditando]         = useState(null)
    const [busqueda,         setBusqueda]         = useState('')
    const [error,            setError]            = useState('')
    const [docenteSel,       setDocenteSel]       = useState(null)
    const [materiasDoc,      setMateriasDoc]      = useState([])
    const [todasMaterias,    setTodasMaterias]    = useState([])
    const [busquedaMateria,  setBusquedaMateria]  = useState('')
    const [espDocente,       setEspDocente]       = useState([])
    const [todasEsp,         setTodasEsp]         = useState([])
    const [sugerencias,      setSugerencias]      = useState([])
    const [vistaPanel,       setVistaPanel]       = useState('materias') // 'materias' | 'especialidades' | 'sugerencias'

    const cargar = async () => {
        const [d, m, e] = await Promise.all([
            axios.get('http://localhost:3000/api/docentes'),
            axios.get('http://localhost:3000/api/docentes/todas-las-materias'),
            axios.get('http://localhost:3000/api/especialidades')
        ])
        setDocentes(d.data)
        setTodasMaterias(m.data)
        setTodasEsp(e.data)
    }

    useEffect(() => { cargar() }, [])

    const cargarMateriasDocente = async (docenteId) => {
        const res = await axios.get(`http://localhost:3000/api/docentes/${docenteId}/materias`)
        setMateriasDoc(res.data)
    }

    const cargarEspDocente = async (docenteId) => {
        const res = await axios.get(`http://localhost:3000/api/especialidades/docente/${docenteId}`)
        setEspDocente(res.data)
    }

    const cargarSugerencias = async (docenteId) => {
        const res = await axios.get(`http://localhost:3000/api/especialidades/sugerencias/${docenteId}`)
        setSugerencias(res.data)
    }

    const seleccionarDocente = (d) => {
        setDocenteSel(d)
        setBusquedaMateria('')
        setVistaPanel('especialidades')
        cargarMateriasDocente(d.id)
        cargarEspDocente(d.id)
        cargarSugerencias(d.id)
    }

    const guardar = async (e) => {
        e.preventDefault(); setError('')
        try {
            if (editando) await axios.put(`http://localhost:3000/api/docentes/${editando.id}`, form)
            else await axios.post('http://localhost:3000/api/docentes', form)
            setForm(FORM_INICIAL); setEditando(null); cargar()
        } catch { setError('Error al guardar docente') }
    }

    const editar = (d) => {
        setEditando(d)
        setForm({
            nombre:            d.nombre,
            email:             d.email || '',
            tipo:              d.tipo,
            sindicalizado:     d.sindicalizado,
            horasMinSindicato: d.horasMinSindicato || '',
            gradoAcademico:    d.gradoAcademico,
            especialidad:      d.especialidad || ''
        })
        window.scrollTo(0, 0)
    }

    const eliminar = async (id) => {
        if (!confirm('¿Eliminar este docente?')) return
        await axios.delete(`http://localhost:3000/api/docentes/${id}`)
        if (docenteSel?.id === id) setDocenteSel(null)
        cargar()
    }

    const cancelar = () => { setEditando(null); setForm(FORM_INICIAL); setError('') }

    // Materias
    const agregarMateria = async (materiaId) => {
        try {
            await axios.post(`http://localhost:3000/api/docentes/${docenteSel.id}/materias`, { materiaId })
            cargarMateriasDocente(docenteSel.id)
            cargarSugerencias(docenteSel.id)
        } catch { setError('Error al agregar materia') }
    }

    const quitarMateria = async (materiaId) => {
        try {
            await axios.delete(`http://localhost:3000/api/docentes/${docenteSel.id}/materias/${materiaId}`)
            cargarMateriasDocente(docenteSel.id)
            cargarSugerencias(docenteSel.id)
        } catch { setError('Error al quitar materia') }
    }

    const confirmarSugerencia = async (materiaId) => {
        try {
            await axios.post(`http://localhost:3000/api/docentes/${docenteSel.id}/materias`, { materiaId })
            cargarMateriasDocente(docenteSel.id)
            cargarSugerencias(docenteSel.id)
        } catch { setError('Error al confirmar sugerencia') }
    }

    // Especialidades
   const agregarEspDocente = async (especialidadId) => {
    try {
        await axios.post(`http://localhost:3000/api/especialidades/docente/${docenteSel.id}`, { especialidadId })
        // Actualizar estado local inmediatamente
        const esp = todasEsp.find(e => e.id === parseInt(especialidadId))
        if (esp) setEspDocente(prev => [...prev, { especialidadId: esp.id, especialidad: esp }])
        // Recargar sugerencias en segundo plano sin bloquear
        cargarSugerencias(docenteSel.id)
    } catch { setError('Error al agregar especialidad') }
}

const quitarEspDocente = async (especialidadId) => {
    try {
        await axios.delete(`http://localhost:3000/api/especialidades/docente/${docenteSel.id}/${especialidadId}`)
        // Actualizar estado local inmediatamente
        setEspDocente(prev => prev.filter(e => e.especialidadId !== especialidadId))
        // Recargar sugerencias en segundo plano sin bloquear
        cargarSugerencias(docenteSel.id)
    } catch { setError('Error al quitar especialidad') }
}

    const docentesFiltrados = docentes.filter(d => {
        const q = busqueda.toLowerCase()
        if (!q) return true
        if (d.nombre.toLowerCase().includes(q)) return true
        if ((d.especialidad || '').toLowerCase().includes(q)) return true
        const carreras = (d.coordinaciones || []).map(rel => rel.coordinacion.programa.nombre.toLowerCase())
        return carreras.some(c => c.includes(q))
    })

    const idsAsignadas   = new Set(materiasDoc.map(m => m.materiaId))
    const idsEspDocente  = new Set(espDocente.map(e => e.especialidadId))
    const idsSugerencias = new Set(sugerencias.map(s => s.materiaId))

    const materiasDisponibles = todasMaterias.filter(m =>
        !idsAsignadas.has(m.id) &&
        !idsSugerencias.has(m.id) &&
        (m.nombre.toLowerCase().includes(busquedaMateria.toLowerCase()) ||
         m.cuatrimestre?.programa?.nombre.toLowerCase().includes(busquedaMateria.toLowerCase()))
    )

    const btnPanel = (vista, label) => (
        <button onClick={() => setVistaPanel(vista)} style={{
            padding: '0.4rem 0.8rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer',
            fontSize: '0.8rem', fontWeight: 'bold',
            backgroundColor: vistaPanel === vista ? '#FCB814' : '#eee',
            color: vistaPanel === vista ? '#221F20' : '#636466'
        }}>{label}</button>
    )

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>👨‍🏫 Docentes</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>← Volver</button>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2.5fr 1.5fr', gap: '2rem' }}>

                {/* Formulario */}
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>{editando ? 'Editar docente' : 'Nuevo docente'}</h3>
                    <form onSubmit={guardar}>
                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Nombre completo *</label>
                            <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required />
                        </div>
                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Email</label>
                            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                        </div>
                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Tipo *</label>
                            <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value, horasMinSindicato: '' })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}>
                                {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div style={{ marginBottom: '0.75rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Grado académico *</label>
                            <select value={form.gradoAcademico} onChange={e => setForm({ ...form, gradoAcademico: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}>
                                {GRADOS.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <div style={{ marginBottom: '0.75rem', padding: '0.75rem', backgroundColor: '#f9f9f9', borderRadius: '0.5rem' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                                <input type="checkbox" checked={form.sindicalizado}
                                    onChange={e => setForm({ ...form, sindicalizado: e.target.checked, horasMinSindicato: '' })} />
                                Sindicalizado
                            </label>
                            {form.sindicalizado && form.tipo === 'PA' && (
                                <div style={{ marginTop: '0.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Horas mínimas garantizadas *</label>
                                    <input type="number" min="1" value={form.horasMinSindicato}
                                        onChange={e => setForm({ ...form, horasMinSindicato: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required />
                                </div>
                            )}
                            {form.sindicalizado && form.tipo !== 'PA' && (
                                <p style={{ fontSize: '0.78rem', color: '#636466', marginTop: '0.4rem', marginBottom: 0 }}>
                                    Los {form.tipo} sindicalizados no requieren horas mínimas.
                                </p>
                            )}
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

                {/* Tabla de docentes */}
                <div>
                    <div style={{ backgroundColor: 'white', padding: '1rem 1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>
                        <input placeholder="Buscar por nombre o carrera..."
                            value={busqueda} onChange={e => setBusqueda(e.target.value)}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                    </div>
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                        <div style={{ padding: '0.75rem 1.5rem', borderBottom: '2px solid #eee', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <strong>Docentes</strong>
                            <span style={{ fontSize: '0.78rem', color: '#636466' }}>({docentesFiltrados.length})</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                                <thead>
                                    <tr style={{ backgroundColor: '#f9f9f9', textAlign: 'left' }}>
                                        <th style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#221F20', whiteSpace: 'nowrap' }}>Nombre</th>
                                        <th style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#221F20' }}>Carrera(s)</th>
                                        <th style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#221F20', whiteSpace: 'nowrap' }}>Tipo</th>
                                        <th style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#221F20', whiteSpace: 'nowrap' }}>Grado</th>
                                        <th style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#221F20' }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {docentesFiltrados.length === 0 && (
                                        <tr><td colSpan={5} style={{ padding: '1.5rem', textAlign: 'center', color: '#636466' }}>No hay docentes.</td></tr>
                                    )}
                                    {docentesFiltrados.map(d => {
                                        const carreras = [...new Set(
                                            (d.coordinaciones || []).map(rel => rel.coordinacion.programa.nombre)
                                        )]
                                        return (
                                            <tr key={d.id} onClick={() => seleccionarDocente(d)}
                                                style={{
                                                    cursor: 'pointer',
                                                    backgroundColor: docenteSel?.id === d.id ? '#FFF8E7' : 'white',
                                                    borderLeft: docenteSel?.id === d.id ? '4px solid #FCB814' : '4px solid transparent',
                                                    borderBottom: '1px solid #f0f0f0',
                                                    transition: 'background-color 0.1s'
                                                }}>
                                                <td style={{ padding: '0.65rem 1rem' }}>
                                                    <div style={{ fontWeight: 'bold', fontSize: '0.88rem' }}>{d.nombre}</div>
                                                    {d.sindicalizado && (
                                                        <span style={{ fontSize: '0.68rem', backgroundColor: '#F26649', color: 'white', padding: '0.1rem 0.35rem', borderRadius: '0.3rem', marginTop: '0.2rem', display: 'inline-block' }}>
                                                            Sind.{d.horasMinSindicato ? ` ${d.horasMinSindicato}h` : ''}
                                                        </span>
                                                    )}
                                                </td>
                                                <td style={{ padding: '0.65rem 1rem' }}>
                                                    {carreras.length === 0 ? (
                                                        <span style={{ color: '#ccc', fontSize: '0.8rem' }}>—</span>
                                                    ) : (
                                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                                                            {carreras.map((c, i) => (
                                                                <span key={i} style={{ fontSize: '0.7rem', backgroundColor: '#e8f4f8', color: '#3D7B93', padding: '0.2rem 0.45rem', borderRadius: '0.35rem', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                                                                    {c}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </td>
                                                <td style={{ padding: '0.65rem 1rem', whiteSpace: 'nowrap' }}>
                                                    <span style={{ fontSize: '0.72rem', backgroundColor: colorTipo(d.tipo), padding: '0.2rem 0.45rem', borderRadius: '0.4rem', fontWeight: 'bold' }}>{d.tipo}</span>
                                                </td>
                                                <td style={{ padding: '0.65rem 1rem', fontSize: '0.78rem', color: '#636466', whiteSpace: 'nowrap' }}>
                                                    {d.gradoAcademico}
                                                </td>
                                                <td style={{ padding: '0.65rem 1rem', whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                                                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                                                        <button onClick={() => editar(d)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>Editar</button>
                                                        <button onClick={() => eliminar(d.id)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>Eliminar</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Panel derecho */}
                <div>
                    {!docenteSel && (
                        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', textAlign: 'center', color: '#636466' }}>
                            Selecciona un docente para gestionar su perfil
                        </div>
                    )}

                    {docenteSel && (
                        <>
                            {/* Tabs */}
                            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                                {btnPanel('especialidades', `🎓 Especialidades (${espDocente.length})`)}
                                {btnPanel('sugerencias', `💡 Sugerencias (${sugerencias.length})`)}
                                {btnPanel('materias', `📚 Perfil (${materiasDoc.length})`)}
                            </div>

                            {/* Especialidades del docente */}
                            {vistaPanel === 'especialidades' && (
                                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                                        <strong>Especialidades de {docenteSel.nombre}</strong>
                                    </div>
                                    {espDocente.length === 0 && <p style={{ padding: '1rem 1.5rem', color: '#636466', fontSize: '0.85rem' }}>Sin especialidades asignadas.</p>}
                                    {espDocente.map(rel => (
                                        <div key={rel.especialidadId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 1.5rem', borderBottom: '1px solid #f0f0f0', fontSize: '0.85rem' }}>
                                            <strong>{rel.especialidad.nombre}</strong>
                                            <button onClick={() => quitarEspDocente(rel.especialidadId)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                Quitar
                                            </button>
                                        </div>
                                    ))}
                                    <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #eee' }}>
                                        <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem' }}>Agregar especialidad</strong>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <select defaultValue="" onChange={e => { if (e.target.value) { agregarEspDocente(e.target.value); e.target.value = '' } }}
                                                style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.85rem' }}>
                                                <option value="">Seleccionar especialidad...</option>
                                                {todasEsp.filter(e => !idsEspDocente.has(e.id)).map(e => (
                                                    <option key={e.id} value={e.id}>{e.nombre}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Sugerencias automáticas */}
                            {vistaPanel === 'sugerencias' && (
                                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                                        <strong>Materias sugeridas por especialidad</strong>
                                    </div>
                                    {sugerencias.length === 0 && (
                                        <p style={{ padding: '1rem 1.5rem', color: '#636466', fontSize: '0.85rem' }}>
                                            Sin sugerencias — asigna especialidades al docente primero.
                                        </p>
                                    )}
                                    {sugerencias.map(s => (
                                        <div key={s.materiaId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 1.5rem', borderBottom: '1px solid #f0f0f0', fontSize: '0.85rem' }}>
                                            <div>
                                                <div style={{ fontWeight: 'bold' }}>{s.nombreMateria} <span style={{ color: '#636466', fontSize: '0.78rem' }}>{s.horasSemanales}h</span></div>
                                                <div style={{ fontSize: '0.75rem', color: '#636466' }}>
                                                    {s.programa} · {s.cuatrimestre}° cuatrimestre · Esp: {s.especialidad} (P{s.prioridad})
                                                </div>
                                            </div>
                                            <button onClick={() => confirmarSugerencia(s.materiaId)}
                                                style={{ padding: '0.3rem 0.6rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                                ✔ Confirmar
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Perfil de materias */}
                            {vistaPanel === 'materias' && (
                                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                                        <strong>Perfil de materias ({materiasDoc.length})</strong>
                                    </div>
                                    {materiasDoc.length === 0 && <p style={{ padding: '1rem 1.5rem', color: '#636466', fontSize: '0.85rem' }}>Sin materias en perfil.</p>}
                                    {materiasDoc.map(rel => (
                                        <div key={rel.materiaId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 1.5rem', borderBottom: '1px solid #f0f0f0', fontSize: '0.85rem' }}>
                                            <div>
                                                <div>{rel.materia.nombre} <span style={{ color: '#636466', fontSize: '0.78rem' }}>{rel.materia.horasSemanales}h</span></div>
                                                <div style={{ fontSize: '0.75rem', color: '#636466' }}>
                                                    {rel.materia.cuatrimestre?.programa?.nombre} · {rel.materia.cuatrimestre?.numero}° cuatrimestre
                                                </div>
                                            </div>
                                            <button onClick={() => quitarMateria(rel.materiaId)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                Quitar
                                            </button>
                                        </div>
                                    ))}
                                    <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #eee' }}>
                                        <input placeholder="Buscar materia para agregar manualmente..."
                                            value={busquedaMateria} onChange={e => setBusquedaMateria(e.target.value)}
                                            style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box', fontSize: '0.85rem', marginBottom: '0.5rem' }} />
                                        <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                            {materiasDisponibles.slice(0, 10).map(m => (
                                                <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0', borderBottom: '1px solid #f0f0f0', fontSize: '0.82rem' }}>
                                                    <div>
                                                        <div>{m.nombre} <span style={{ color: '#636466' }}>{m.horasSemanales}h</span></div>
                                                        <div style={{ fontSize: '0.75rem', color: '#636466' }}>{m.cuatrimestre?.programa?.nombre} · {m.cuatrimestre?.numero}°</div>
                                                    </div>
                                                    <button onClick={() => agregarMateria(m.id)} style={{ padding: '0.25rem 0.5rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                                        + Agregar
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}