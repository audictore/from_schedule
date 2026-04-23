import { useState, useEffect } from 'react'
import axios from 'axios'

const TIPOS       = ['CARRERA', 'MAESTRIA', 'DOCTORADO']
const CICLOS      = ['BASE', 'TSU', 'FORMACION_FINAL']
const TIPOS_SALON = ['NORMAL', 'MULTIMEDIA', 'MULTIUSOS']
const FORM_INICIAL = { nombre: '', tipo: 'CARRERA' }
const FORM_CUATRI  = { numero: 1, ciclo: 'BASE', tsuId: '' }
const FORM_MATERIA = { nombre: '', horasSemanales: 2, tipoSalonRequerido: '', esTutoria: false, esIngles: false }

export default function Programas({ onVolver }) {
    const [programas,        setProgramas]        = useState([])
    const [programaData,     setProgramaData]     = useState({})
    const [form,             setForm]             = useState(FORM_INICIAL)
    const [editando,         setEditando]         = useState(null)
    const [expandido,        setExpandido]        = useState(null)
    const [formCuatri,       setFormCuatri]       = useState(FORM_CUATRI)
    const [editandoCuatri,   setEditandoCuatri]   = useState(null)
    const [formEditCuatri,   setFormEditCuatri]   = useState(FORM_CUATRI)
    const [expandidoCuatri,  setExpandidoCuatri]  = useState(null)
    const [formMateria,      setFormMateria]      = useState(FORM_MATERIA)
    const [editandoMateria,  setEditandoMateria]  = useState(null)
    const [expandidoMateria, setExpandidoMateria] = useState(null)
    const [todasEsp,         setTodasEsp]         = useState([])
    const [formEsp,          setFormEsp]          = useState({ especialidadId: '', prioridad: 1 })
    const [nuevoTsu,         setNuevoTsu]         = useState('')
    const [error,            setError]            = useState('')

    const cargar = async () => {
        const [p, e] = await Promise.all([
            axios.get('http://localhost:3000/api/programas'),
            axios.get('http://localhost:3000/api/especialidades')
        ])
        setProgramas(p.data)
        setTodasEsp(e.data)
    }

    useEffect(() => { cargar() }, [])

    const cargarCompleto = async (programaId) => {
        const res = await axios.get(`http://localhost:3000/api/programas/${programaId}/completo`)
        setProgramaData(prev => ({ ...prev, [programaId]: res.data }))
    }

    const toggleExpandido = (id) => {
        if (expandido === id) setExpandido(null)
        else { setExpandido(id); cargarCompleto(id) }
    }

    const toggleExpandidoCuatri = (id) => {
        if (expandidoCuatri === id) setExpandidoCuatri(null)
        else setExpandidoCuatri(id)
    }

    const toggleExpandidoMateria = (id) => {
        if (expandidoMateria === id) setExpandidoMateria(null)
        else setExpandidoMateria(id)
    }

    const guardar = async (e) => {
        e.preventDefault(); setError('')
        try {
            if (editando) await axios.put(`http://localhost:3000/api/programas/${editando.id}`, form)
            else await axios.post('http://localhost:3000/api/programas', form)
            setForm(FORM_INICIAL); setEditando(null); cargar()
        } catch { setError('Error al guardar') }
    }

    const editar = (p) => { setEditando(p); setForm({ nombre: p.nombre, tipo: p.tipo }); window.scrollTo(0, 0) }
    const eliminar = async (id) => {
        if (!confirm('¿Eliminar este programa?')) return
        await axios.delete(`http://localhost:3000/api/programas/${id}`); cargar()
    }
    const cancelar = () => { setEditando(null); setForm(FORM_INICIAL); setError('') }

    const agregarTsu = async (programaId) => {
        if (!nuevoTsu.trim()) return
        try {
            await axios.post(`http://localhost:3000/api/programas/${programaId}/tsus`, { nombre: nuevoTsu.trim() })
            setNuevoTsu(''); cargarCompleto(programaId)
        } catch { setError('Error al agregar TSU') }
    }

    const eliminarTsu = async (tsuId, programaId) => {
        if (!confirm('¿Eliminar este TSU?')) return
        try {
            await axios.delete(`http://localhost:3000/api/programas/tsus/${tsuId}`)
            cargarCompleto(programaId)
        } catch { setError('Error al eliminar TSU') }
    }

    const agregarCuatrimestre = async (programaId) => {
        try {
            const tsus = programaData[programaId]?.tsus || []
            const tsuNombre = formCuatri.ciclo === 'TSU'
                ? tsus.find(t => t.id === parseInt(formCuatri.tsuId))?.nombre || null
                : null
            await axios.post(`http://localhost:3000/api/programas/${programaId}/cuatrimestres`, {
                numero: formCuatri.numero, ciclo: formCuatri.ciclo, tsu: tsuNombre
            })
            setFormCuatri(FORM_CUATRI); cargarCompleto(programaId)
        } catch { setError('Error al agregar cuatrimestre') }
    }

    const iniciarEditarCuatri = (c, programaId) => {
        setEditandoCuatri(c.id)
        const tsus = programaData[programaId]?.tsus || []
        const tsuObj = tsus.find(t => t.nombre === c.tsu)
        setFormEditCuatri({ numero: c.numero, ciclo: c.ciclo, tsuId: tsuObj?.id || '' })
    }

    const guardarCuatrimestre = async (cuatrimestreId, programaId) => {
        try {
            const tsus = programaData[programaId]?.tsus || []
            const tsuNombre = formEditCuatri.ciclo === 'TSU'
                ? tsus.find(t => t.id === parseInt(formEditCuatri.tsuId))?.nombre || null
                : null
            await axios.put(`http://localhost:3000/api/programas/cuatrimestres/${cuatrimestreId}`, {
                numero: formEditCuatri.numero, ciclo: formEditCuatri.ciclo, tsu: tsuNombre
            })
            setEditandoCuatri(null); cargarCompleto(programaId)
        } catch { setError('Error al guardar cuatrimestre') }
    }

    const eliminarCuatrimestre = async (id, programaId) => {
        if (!confirm('¿Eliminar este cuatrimestre y todas sus materias?')) return
        await axios.delete(`http://localhost:3000/api/programas/cuatrimestres/${id}`)
        cargarCompleto(programaId)
    }

    const agregarMateria = async (cuatrimestreId, programaId) => {
        try {
            await axios.post(`http://localhost:3000/api/programas/cuatrimestres/${cuatrimestreId}/materias`, formMateria)
            setFormMateria(FORM_MATERIA); cargarCompleto(programaId)
        } catch { setError('Error al agregar materia') }
    }

    const guardarMateria = async (cuatrimestreId, programaId) => {
        try {
            await axios.put(`http://localhost:3000/api/programas/materias/${editandoMateria.id}`, editandoMateria)
            setEditandoMateria(null); cargarCompleto(programaId)
        } catch { setError('Error al editar materia') }
    }

    const eliminarMateria = async (id, cuatrimestreId, programaId) => {
        if (!confirm('¿Eliminar esta materia?')) return
        await axios.delete(`http://localhost:3000/api/programas/materias/${id}`)
        cargarCompleto(programaId)
    }

    const agregarEspMateria = async (materiaId, programaId) => {
        if (!formEsp.especialidadId) return
        try {
            await axios.post(`http://localhost:3000/api/especialidades/materia/${materiaId}`, formEsp)
            setFormEsp({ especialidadId: '', prioridad: 1 }); cargarCompleto(programaId)
        } catch { setError('Error al agregar especialidad') }
    }

    const eliminarEspMateria = async (materiaId, especialidadId, programaId) => {
        try {
            await axios.delete(`http://localhost:3000/api/especialidades/materia/${materiaId}/${especialidadId}`)
            cargarCompleto(programaId)
        } catch { setError('Error al eliminar especialidad') }
    }

    const editarPrioridadEsp = async (materiaId, especialidadId, prioridad, programaId) => {
        try {
            await axios.put(`http://localhost:3000/api/especialidades/materia/${materiaId}/${especialidadId}`, { prioridad })
            cargarCompleto(programaId)
        } catch { setError('Error al editar prioridad') }
    }

    const colorTipo  = (tipo)  => ({ CARRERA: '#FCB814', MAESTRIA: '#81C99C', DOCTORADO: '#8781BD' }[tipo]  || '#ccc')
    const colorCiclo = (ciclo) => ({ BASE: '#3D7B93', TSU: '#FCB814', FORMACION_FINAL: '#81C99C' }[ciclo] || '#ccc')
    const inputStyle = { width: '100%', padding: '0.35rem', borderRadius: '0.4rem', border: '1px solid #ccc', boxSizing: 'border-box', fontSize: '0.8rem' }

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>🏫 Programas educativos</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>← Volver</button>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>{editando ? 'Editar programa' : 'Nuevo programa'}</h3>
                    <form onSubmit={guardar}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Nombre *</label>
                            <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required />
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Tipo *</label>
                            <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }}>
                                {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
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

                <div>
                    <div style={{ backgroundColor: 'white', padding: '1rem 1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '0.5rem' }}>
                        <strong>Programas registrados ({programas.length})</strong>
                    </div>
                    {programas.map(p => {
                        const pd = programaData[p.id]
                        const tsus = pd?.tsus || []
                        const cuatrimestres = pd?.cuatrimestres || []

                        return (
                            <div key={p.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>
                                <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: expandido === p.id ? '1px solid #eee' : 'none' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <strong>{p.nombre}</strong>
                                        <span style={{ fontSize: '0.75rem', backgroundColor: colorTipo(p.tipo), padding: '0.2rem 0.5rem', borderRadius: '0.5rem' }}>{p.tipo}</span>
                                        {pd && <span style={{ fontSize: '0.75rem', color: '#636466' }}>{cuatrimestres.length} cuatrimestres</span>}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={() => toggleExpandido(p.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                            {expandido === p.id ? 'Cerrar' : 'Gestionar'}
                                        </button>
                                        <button onClick={() => editar(p)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>Editar</button>
                                        <button onClick={() => eliminar(p.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>Eliminar</button>
                                    </div>
                                </div>

                                {expandido === p.id && (
                                    <div style={{ padding: '1rem 1.5rem' }}>

                                        {/* TSUs */}
                                        <div style={{ backgroundColor: '#f9f9f9', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1rem' }}>
                                            <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.5rem' }}>TSUs del programa</strong>
                                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                                                {tsus.length === 0 && <span style={{ fontSize: '0.8rem', color: '#636466' }}>Sin TSUs registrados</span>}
                                                {tsus.map(t => (
                                                    <span key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', backgroundColor: '#FCB814', padding: '0.2rem 0.5rem', borderRadius: '0.4rem', fontSize: '0.8rem' }}>
                                                        {t.nombre}
                                                        <button onClick={() => eliminarTsu(t.id, p.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '0.8rem', fontWeight: 'bold', color: '#221F20' }}>×</button>
                                                    </span>
                                                ))}
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <input value={nuevoTsu} onChange={e => setNuevoTsu(e.target.value)}
                                                    placeholder="Nombre del TSU (ej: GCH, EFEP...)"
                                                    style={{ flex: 1, padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.8rem' }}
                                                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarTsu(p.id) } }} />
                                                <button onClick={() => agregarTsu(p.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                                    + Agregar
                                                </button>
                                            </div>
                                        </div>

                                        {/* Cuatrimestres */}
                                        {cuatrimestres.length === 0 && <p style={{ color: '#636466', fontSize: '0.85rem' }}>Sin cuatrimestres.</p>}

                                        {cuatrimestres.map(c => (
                                            <div key={c.id} style={{ marginBottom: '0.75rem', border: '1px solid #eee', borderRadius: '0.5rem' }}>

                                                {editandoCuatri === c.id ? (
                                                    <div style={{ padding: '0.75rem', backgroundColor: '#FFF8E7' }}>
                                                        <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem' }}>Editar cuatrimestre</strong>
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto auto', gap: '0.5rem', alignItems: 'end' }}>
                                                            <div>
                                                                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>Número</label>
                                                                <input type="number" min="1" max="12" value={formEditCuatri.numero}
                                                                    onChange={e => setFormEditCuatri({ ...formEditCuatri, numero: e.target.value })}
                                                                    style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #ccc', boxSizing: 'border-box', fontSize: '0.8rem' }} />
                                                            </div>
                                                            <div>
                                                                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>Ciclo</label>
                                                                <select value={formEditCuatri.ciclo}
                                                                    onChange={e => setFormEditCuatri({ ...formEditCuatri, ciclo: e.target.value, tsuId: '' })}
                                                                    style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.8rem' }}>
                                                                    {CICLOS.map(cl => <option key={cl} value={cl}>{cl}</option>)}
                                                                </select>
                                                            </div>
                                                            <div>
                                                                <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>TSU</label>
                                                                <select value={formEditCuatri.tsuId}
                                                                    onChange={e => setFormEditCuatri({ ...formEditCuatri, tsuId: e.target.value })}
                                                                    style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.8rem' }}
                                                                    disabled={formEditCuatri.ciclo !== 'TSU'}>
                                                                    <option value="">Ninguno</option>
                                                                    {tsus.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                                                                </select>
                                                            </div>
                                                            <button onClick={() => guardarCuatrimestre(c.id, p.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                                                Guardar
                                                            </button>
                                                            <button onClick={() => setEditandoCuatri(null)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                                                Cancelar
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                            <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{c.numero}° cuatrimestre</span>
                                                            <span style={{ fontSize: '0.75rem', backgroundColor: colorCiclo(c.ciclo), padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>{c.ciclo}</span>
                                                            {c.tsu && <span style={{ fontSize: '0.75rem', backgroundColor: '#eee', padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>{c.tsu}</span>}
                                                            <span style={{ fontSize: '0.75rem', color: '#636466' }}>({c.materias?.length || 0} materias)</span>
                                                        </div>
                                                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                                                            <button onClick={() => toggleExpandidoCuatri(c.id)} style={{ padding: '0.25rem 0.6rem', backgroundColor: '#8781BD', color: 'white', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                                {expandidoCuatri === c.id ? 'Cerrar' : 'Materias'}
                                                            </button>
                                                            <button onClick={() => iniciarEditarCuatri(c, p.id)} style={{ padding: '0.25rem 0.6rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                                Editar
                                                            </button>
                                                            <button onClick={() => eliminarCuatrimestre(c.id, p.id)} style={{ padding: '0.25rem 0.6rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem' }}>Eliminar</button>
                                                        </div>
                                                    </div>
                                                )}

                                                {expandidoCuatri === c.id && (
                                                    <div style={{ padding: '0.75rem', borderTop: '1px solid #eee', backgroundColor: '#fafafa' }}>
                                                        {(c.materias || []).length === 0 && <p style={{ color: '#636466', fontSize: '0.8rem', margin: '0 0 0.5rem' }}>Sin materias.</p>}

                                                        {(c.materias || []).map(m => (
                                                            <div key={m.id} style={{ marginBottom: '0.4rem', border: '1px solid #eee', borderRadius: '0.4rem', backgroundColor: 'white' }}>
                                                                {editandoMateria?.id === m.id ? (
                                                                    <div style={{ padding: '0.5rem' }}>
                                                                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.4rem', marginBottom: '0.4rem' }}>
                                                                            <div>
                                                                                <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Nombre</label>
                                                                                <input value={editandoMateria.nombre} onChange={e => setEditandoMateria({ ...editandoMateria, nombre: e.target.value })} style={inputStyle} />
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Horas/sem</label>
                                                                                <input type="number" min="1" max="25" value={editandoMateria.horasSemanales} onChange={e => setEditandoMateria({ ...editandoMateria, horasSemanales: e.target.value })} style={inputStyle} />
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Salón especial</label>
                                                                                <select value={editandoMateria.tipoSalonRequerido || ''} onChange={e => setEditandoMateria({ ...editandoMateria, tipoSalonRequerido: e.target.value })} style={{ ...inputStyle, padding: '0.35rem' }}>
                                                                                    <option value="">Cualquiera</option>
                                                                                    {TIPOS_SALON.map(t => <option key={t} value={t}>{t}</option>)}
                                                                                </select>
                                                                            </div>
                                                                        </div>
                                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: '0.4rem', alignItems: 'end' }}>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', paddingTop: '1rem' }}>
                                                                                <input type="checkbox" checked={editandoMateria.esTutoria} onChange={e => setEditandoMateria({ ...editandoMateria, esTutoria: e.target.checked })} />
                                                                                <label style={{ fontSize: '0.78rem' }}>Tutoría</label>
                                                                            </div>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', paddingTop: '1rem' }}>
                                                                                <input type="checkbox" checked={editandoMateria.esIngles} onChange={e => setEditandoMateria({ ...editandoMateria, esIngles: e.target.checked })} />
                                                                                <label style={{ fontSize: '0.78rem' }}>Inglés</label>
                                                                            </div>
                                                                            <button onClick={() => guardarMateria(c.id, p.id)} style={{ padding: '0.35rem 0.7rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.78rem' }}>Guardar</button>
                                                                            <button onClick={() => setEditandoMateria(null)} style={{ padding: '0.35rem 0.7rem', backgroundColor: '#ccc', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.78rem' }}>Cancelar</button>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <div>
                                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.5rem', fontSize: '0.8rem' }}>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                                                <span>{m.nombre}</span>
                                                                                <span style={{ backgroundColor: '#eee', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>{m.horasSemanales}h</span>
                                                                                {m.esTutoria && <span style={{ backgroundColor: '#81C99C', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>Tutoría</span>}
                                                                                {m.esIngles && <span style={{ backgroundColor: '#3D7B93', color: 'white', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>Inglés</span>}
                                                                                {m.tsu && <span style={{ backgroundColor: '#FCB814', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>{m.tsu}</span>}
                                                                                {m.tipoSalonRequerido && <span style={{ backgroundColor: '#8781BD', color: 'white', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>{m.tipoSalonRequerido}</span>}
                                                                                {(m.especialidades || []).map(e => (
                                                                                    <span key={e.especialidadId} style={{ backgroundColor: '#F26649', color: 'white', padding: '0.1rem 0.3rem', borderRadius: '0.3rem', fontSize: '0.72rem' }}>
                                                                                        P{e.prioridad}: {e.especialidad.nombre}
                                                                                    </span>
                                                                                ))}
                                                                            </div>
                                                                            <div style={{ display: 'flex', gap: '0.3rem' }}>
                                                                                <button onClick={() => toggleExpandidoMateria(m.id)} style={{ padding: '0.2rem 0.5rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.3rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                                                    {expandidoMateria === m.id ? 'Cerrar' : 'Esp.'}
                                                                                </button>
                                                                                <button onClick={() => setEditandoMateria({ ...m })} style={{ padding: '0.2rem 0.5rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.3rem', cursor: 'pointer', fontSize: '0.75rem' }}>Editar</button>
                                                                                <button onClick={() => eliminarMateria(m.id, c.id, p.id)} style={{ padding: '0.2rem 0.5rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.3rem', cursor: 'pointer', fontSize: '0.75rem' }}>Eliminar</button>
                                                                            </div>
                                                                        </div>

                                                                        {expandidoMateria === m.id && (
                                                                            <div style={{ padding: '0.5rem', borderTop: '1px solid #eee', backgroundColor: '#fafafa' }}>
                                                                                <strong style={{ fontSize: '0.78rem', display: 'block', marginBottom: '0.4rem' }}>Especialidades requeridas</strong>
                                                                                {(m.especialidades || []).length === 0 && <p style={{ fontSize: '0.78rem', color: '#636466', margin: '0 0 0.4rem' }}>Sin especialidades.</p>}
                                                                                {(m.especialidades || []).map(e => (
                                                                                    <div key={e.especialidadId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.3rem 0', fontSize: '0.78rem', borderBottom: '1px solid #eee', gap: '0.5rem' }}>
                                                                                        <span style={{ flex: 1 }}>{e.especialidad.nombre}</span>
                                                                                        <input type="number" min="1" max="5" defaultValue={e.prioridad}
                                                                                            onBlur={async (ev) => {
                                                                                                const nueva = parseInt(ev.target.value)
                                                                                                if (nueva !== e.prioridad) await editarPrioridadEsp(m.id, e.especialidadId, nueva, p.id)
                                                                                            }}
                                                                                            style={{ width: '45px', padding: '0.2rem', borderRadius: '0.3rem', border: '1px solid #ccc', fontSize: '0.78rem', textAlign: 'center' }} />
                                                                                        <button onClick={() => eliminarEspMateria(m.id, e.especialidadId, p.id)} style={{ padding: '0.15rem 0.4rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.3rem', cursor: 'pointer', fontSize: '0.72rem' }}>Quitar</button>
                                                                                    </div>
                                                                                ))}
                                                                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '0.4rem', marginTop: '0.5rem', alignItems: 'end' }}>
                                                                                    <div>
                                                                                        <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Especialidad</label>
                                                                                        <select value={formEsp.especialidadId} onChange={e => setFormEsp({ ...formEsp, especialidadId: e.target.value })}
                                                                                            style={{ width: '100%', padding: '0.3rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.78rem' }}>
                                                                                            <option value="">Seleccionar...</option>
                                                                                            {todasEsp.filter(e => !(m.especialidades || []).some(ea => ea.especialidadId === e.id)).map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                                                                                        </select>
                                                                                    </div>
                                                                                    <div>
                                                                                        <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Prioridad</label>
                                                                                        <input type="number" min="1" max="5" value={formEsp.prioridad}
                                                                                            onChange={e => setFormEsp({ ...formEsp, prioridad: e.target.value })}
                                                                                            style={{ width: '100%', padding: '0.3rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.78rem', boxSizing: 'border-box' }} />
                                                                                    </div>
                                                                                    <button onClick={() => agregarEspMateria(m.id, p.id)} style={{ padding: '0.3rem 0.6rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.78rem' }}>
                                                                                        + Agregar
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}

                                                        {/* Agregar materia */}
                                                        <div style={{ marginTop: '0.75rem', padding: '0.75rem', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #eee' }}>
                                                            <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
                                                                Agregar materia {c.tsu ? `(TSU: ${c.tsu})` : ''}
                                                            </strong>
                                                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.4rem', marginBottom: '0.4rem' }}>
                                                                <div>
                                                                    <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Nombre *</label>
                                                                    <input value={formMateria.nombre} onChange={e => setFormMateria({ ...formMateria, nombre: e.target.value })} style={inputStyle} />
                                                                </div>
                                                                <div>
                                                                    <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Horas/sem *</label>
                                                                    <input type="number" min="1" max="25" value={formMateria.horasSemanales} onChange={e => setFormMateria({ ...formMateria, horasSemanales: e.target.value })} style={inputStyle} />
                                                                </div>
                                                                <div>
                                                                    <label style={{ display: 'block', fontSize: '0.72rem', marginBottom: '0.1rem' }}>Salón especial</label>
                                                                    <select value={formMateria.tipoSalonRequerido} onChange={e => setFormMateria({ ...formMateria, tipoSalonRequerido: e.target.value })} style={{ ...inputStyle, padding: '0.35rem' }}>
                                                                        <option value="">Cualquiera</option>
                                                                        {TIPOS_SALON.map(t => <option key={t} value={t}>{t}</option>)}
                                                                    </select>
                                                                </div>
                                                            </div>
                                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.4rem', alignItems: 'end' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingTop: '1rem' }}>
                                                                    <input type="checkbox" id={`tut_${c.id}`} checked={formMateria.esTutoria} onChange={e => setFormMateria({ ...formMateria, esTutoria: e.target.checked })} />
                                                                    <label htmlFor={`tut_${c.id}`} style={{ fontSize: '0.78rem', cursor: 'pointer' }}>Tutoría</label>
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingTop: '1rem' }}>
                                                                    <input type="checkbox" id={`ing_${c.id}`} checked={formMateria.esIngles} onChange={e => setFormMateria({ ...formMateria, esIngles: e.target.checked })} />
                                                                    <label htmlFor={`ing_${c.id}`} style={{ fontSize: '0.78rem', cursor: 'pointer' }}>Inglés</label>
                                                                </div>
                                                                <button onClick={() => agregarMateria(c.id, p.id)} style={{ padding: '0.35rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                                                    Agregar
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}

                                        {/* Agregar cuatrimestre */}
                                        <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: '#f9f9f9', borderRadius: '0.5rem' }}>
                                            <strong style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.85rem' }}>Agregar cuatrimestre</strong>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.5rem', alignItems: 'end' }}>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Número</label>
                                                    <input type="number" min="1" max="12" value={formCuatri.numero} onChange={e => setFormCuatri({ ...formCuatri, numero: e.target.value })}
                                                        style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Ciclo</label>
                                                    <select value={formCuatri.ciclo} onChange={e => setFormCuatri({ ...formCuatri, ciclo: e.target.value, tsuId: '' })}
                                                        style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}>
                                                        {CICLOS.map(c => <option key={c} value={c}>{c}</option>)}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>TSU</label>
                                                    <select value={formCuatri.tsuId} onChange={e => setFormCuatri({ ...formCuatri, tsuId: e.target.value })}
                                                        style={{ width: '100%', padding: '0.4rem', borderRadius: '0.5rem', border: '1px solid #ccc' }}
                                                        disabled={formCuatri.ciclo !== 'TSU'}>
                                                        <option value="">Ninguno</option>
                                                        {tsus.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                                                    </select>
                                                </div>
                                                <button onClick={() => agregarCuatrimestre(p.id)} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                                    Agregar
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}