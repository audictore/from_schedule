import { useState, useEffect } from 'react'
import axios from 'axios'

const colorTipo = (tipo) => ({
    PA:             '#FCB814',
    PTC:            '#3D7B93',
    ADMINISTRATIVO: '#8781BD',
    COORDINADOR:    '#81C99C'
}[tipo] || '#ccc')

const GRADOS = ['LICENCIATURA', 'MAESTRIA', 'DOCTORADO']

export default function PerfilDocente({ docente, coordinacion, onVolver }) {
    // ── Info editable ──────────────────────────────────────────────────
    const [form, setForm] = useState({
        gradoAcademico: docente.gradoAcademico || 'LICENCIATURA',
        especialidad:   docente.especialidad   || '',
    })
    const [limites, setLimites] = useState({
        horasClaseMinimas: 0,
        horasClaseMaximas: 0,
    })
    const [guardandoInfo,    setGuardandoInfo]    = useState(false)
    const [guardandoLimites, setGuardandoLimites] = useState(false)
    const [msgInfo,          setMsgInfo]          = useState('')

    // ── Materias ───────────────────────────────────────────────────────
    const [materiasDocente,  setMateriasDocente]  = useState([])   // DocenteMateria[]
    const [todasMaterias,    setTodasMaterias]    = useState([])   // Materia[]
    const [especialidades,   setEspecialidades]   = useState([])   // Especialidad[]
    const [busqueda,         setBusqueda]         = useState('')
    const [cargando,         setCargando]         = useState(true)

    // ── Carga inicial ──────────────────────────────────────────────────
    const cargar = async () => {
        setCargando(true)
        try {
            const [rMaterias, rTodas, rHoras, rEsp] = await Promise.all([
                axios.get(`http://localhost:3000/api/docentes/${docente.id}/materias`),
                axios.get('http://localhost:3000/api/docentes/todas-las-materias'),
                axios.get(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga-horas`),
                axios.get('http://localhost:3000/api/especialidades')
            ])
            setMateriasDocente(rMaterias.data)
            setTodasMaterias(rTodas.data)
            setEspecialidades(rEsp.data)

            // Buscar los límites de este docente en la tabla de horas
            const fila = rHoras.data.find(d => d.docenteId === docente.id)
            if (fila) {
                setLimites({
                    horasClaseMinimas: fila.horasClaseMinimas || 0,
                    horasClaseMaximas: fila.horasClaseMaximas || 0,
                })
            }
        } catch { console.error('Error al cargar perfil') }
        finally { setCargando(false) }
    }

    useEffect(() => { cargar() }, [])

    // ── Guardar info básica ────────────────────────────────────────────
    const guardarInfo = async () => {
        setGuardandoInfo(true)
        setMsgInfo('')
        try {
            await axios.put(`http://localhost:3000/api/docentes/${docente.id}`, {
                nombre:         docente.nombre,
                email:          docente.email,
                tipo:           docente.tipo,
                sindicalizado:  docente.sindicalizado,
                gradoAcademico: form.gradoAcademico,
                especialidad:   form.especialidad || null,
            })
            setMsgInfo('✅ Información actualizada')
            setTimeout(() => setMsgInfo(''), 3000)
        } catch { setMsgInfo('❌ Error al guardar') }
        finally { setGuardandoInfo(false) }
    }

    // ── Guardar límites de carga (horasClaseMinimas / Máximas) ─────────
    const guardarLimites = async () => {
        setGuardandoLimites(true)
        try {
            await axios.put(
                `http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga-horas/${docente.id}`,
                {
                    horasClaseMinimas: parseInt(limites.horasClaseMinimas) || 0,
                    horasClaseMaximas: parseInt(limites.horasClaseMaximas) || 0,
                    horasInvestigacion: 0, horasGestion: 0,
                    horasAsesorias: 0, alumnosEstadia: 0, horasPreparacion: 0,
                }
            )
            setMsgInfo('✅ Límites actualizados')
            setTimeout(() => setMsgInfo(''), 3000)
        } catch { setMsgInfo('❌ Error al guardar límites') }
        finally { setGuardandoLimites(false) }
    }

    // ── Agregar / quitar materia ───────────────────────────────────────
    const agregarMateria = async (materiaId) => {
        try {
            await axios.post(`http://localhost:3000/api/docentes/${docente.id}/materias`, { materiaId })
            await cargar()
        } catch (err) {
            alert(err?.response?.data?.error || 'Error al agregar materia')
        }
    }

    const quitarMateria = async (materiaId) => {
        try {
            await axios.delete(`http://localhost:3000/api/docentes/${docente.id}/materias/${materiaId}`)
            await cargar()
        } catch { alert('Error al quitar materia') }
    }

    // ── Filtrar catálogo ───────────────────────────────────────────────
    const idsAsignados = new Set(materiasDocente.map(m => m.materiaId))

    const catalogo = todasMaterias.filter(m =>
        !idsAsignados.has(m.id) &&
        !m.esTutoria &&
        (busqueda === '' ||
            m.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
            (m.cuatrimestre?.programa?.nombre || '').toLowerCase().includes(busqueda.toLowerCase()))
    )

    // Agrupar materias asignadas por programa
    const gruposAsignados = materiasDocente.reduce((acc, rel) => {
        const prog = rel.materia?.cuatrimestre?.programa?.nombre || 'Sin programa'
        if (!acc[prog]) acc[prog] = []
        acc[prog].push(rel)
        return acc
    }, {})

    const esPTC = ['PTC', 'ADMINISTRATIVO', 'COORDINADOR'].includes(docente.tipo)

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <h2 style={{ margin: 0 }}>✏️ Perfil del docente</h2>
                    <span style={{ fontSize: '0.75rem', backgroundColor: colorTipo(docente.tipo), padding: '0.25rem 0.6rem', borderRadius: '0.4rem', fontWeight: 'bold' }}>
                        {docente.tipo}
                    </span>
                </div>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <div style={{ padding: '1.5rem 2rem', display: 'grid', gridTemplateColumns: '340px 1fr', gap: '1.5rem', alignItems: 'start' }}>

                {/* ── Panel izquierdo: info + límites ─────────────────── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* Nombre (read-only) */}
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', padding: '1.25rem 1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
                        <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem' }}>{docente.nombre}</h3>
                        <div style={{ fontSize: '0.8rem', color: '#636466', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            {docente.email && <span>📧 {docente.email}</span>}
                            {docente.sindicalizado && (
                                <span style={{ color: '#F26649', fontWeight: 'bold' }}>🔗 Sindicalizado</span>
                            )}
                        </div>
                    </div>

                    {/* Info editable */}
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', padding: '1.25rem 1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
                        <strong style={{ fontSize: '0.9rem' }}>Información académica</strong>

                        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <label style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                Grado académico
                                <select value={form.gradoAcademico} onChange={e => setForm(p => ({ ...p, gradoAcademico: e.target.value }))}
                                    style={{ padding: '0.4rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.82rem' }}>
                                    {GRADOS.map(g => <option key={g} value={g}>{g}</option>)}
                                </select>
                            </label>

                            <label style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                Especialidad / área
                                <select value={form.especialidad}
                                    onChange={e => setForm(p => ({ ...p, especialidad: e.target.value }))}
                                    style={{ padding: '0.4rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.82rem' }}>
                                    <option value=''>— Sin especialidad —</option>
                                    {especialidades.map(e => (
                                        <option key={e.id} value={e.nombre}>{e.nombre}</option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {msgInfo && <p style={{ fontSize: '0.8rem', marginTop: '0.75rem', marginBottom: 0, color: msgInfo.startsWith('✅') ? '#3a7a5a' : '#c0392b' }}>{msgInfo}</p>}

                        <button onClick={guardarInfo} disabled={guardandoInfo}
                            style={{ marginTop: '1rem', width: '100%', padding: '0.5rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                            {guardandoInfo ? '⏳ Guardando...' : '💾 Guardar información'}
                        </button>
                    </div>

                    {/* Límites de carga (solo PTC/ADMIN/COORD) */}
                    {esPTC && (
                        <div style={{ backgroundColor: 'white', borderRadius: '1rem', padding: '1.25rem 1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
                            <strong style={{ fontSize: '0.9rem' }}>Límites de horas clase</strong>
                            <p style={{ fontSize: '0.75rem', color: '#636466', margin: '0.3rem 0 0.75rem' }}>
                                El autoasignar respetará estos límites al distribuir materias.
                            </p>

                            {cargando ? (
                                <p style={{ fontSize: '0.8rem', color: '#aaa' }}>Cargando...</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <label style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        Mínimo de horas clase
                                        <input type="number" min="0" max="100"
                                            value={limites.horasClaseMinimas}
                                            onChange={e => setLimites(p => ({ ...p, horasClaseMinimas: e.target.value }))}
                                            style={{ padding: '0.4rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.82rem', width: '80px' }}
                                        />
                                    </label>
                                    <label style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        Máximo de horas clase
                                        <input type="number" min="0" max="100"
                                            value={limites.horasClaseMaximas}
                                            onChange={e => setLimites(p => ({ ...p, horasClaseMaximas: e.target.value }))}
                                            style={{ padding: '0.4rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.82rem', width: '80px' }}
                                        />
                                    </label>

                                    <button onClick={guardarLimites} disabled={guardandoLimites}
                                        style={{ padding: '0.5rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                                        {guardandoLimites ? '⏳ Guardando...' : '💾 Guardar límites'}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* ── Panel derecho: materias ──────────────────────────── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* Materias asignadas */}
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
                        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>📚 Materias que puede impartir ({materiasDocente.length})</strong>
                            <span style={{ fontSize: '0.75rem', color: '#636466' }}>
                                El autoasignar solo usará estas materias para este docente
                            </span>
                        </div>

                        {cargando ? (
                            <p style={{ padding: '1rem 1.5rem', color: '#636466' }}>Cargando...</p>
                        ) : materiasDocente.length === 0 ? (
                            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#636466' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</div>
                                <p style={{ margin: 0, fontSize: '0.9rem' }}>Sin materias asignadas</p>
                                <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: '#F26649' }}>
                                    El autoasignar no podrá asignar materias a este docente hasta que agregues al menos una.
                                </p>
                            </div>
                        ) : (
                            <div>
                                {Object.entries(gruposAsignados).map(([prog, rels]) => (
                                    <div key={prog}>
                                        <div style={{ padding: '0.4rem 1.5rem', backgroundColor: '#f9f9f9', fontSize: '0.72rem', color: '#636466', fontWeight: 'bold', borderBottom: '1px solid #eee' }}>
                                            {prog}
                                        </div>
                                        {rels.map(rel => (
                                            <div key={rel.materiaId} style={{ padding: '0.6rem 1.5rem', borderBottom: '1px solid #f5f5f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                                    <span style={{ fontSize: '0.88rem' }}>{rel.materia.nombre}</span>
                                                    <span style={{ fontSize: '0.68rem', backgroundColor: '#eee', padding: '0.1rem 0.4rem', borderRadius: '0.3rem', color: '#636466' }}>
                                                        {rel.materia.horasSemanales}h/sem
                                                    </span>
                                                    {rel.materia.esTutoria && (
                                                        <span style={{ fontSize: '0.68rem', backgroundColor: '#81C99C', padding: '0.1rem 0.4rem', borderRadius: '0.3rem' }}>Tutoría</span>
                                                    )}
                                                </div>
                                                <button onClick={() => quitarMateria(rel.materiaId)}
                                                    style={{ padding: '0.2rem 0.6rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Catálogo para agregar */}
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
                        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee' }}>
                            <strong>➕ Agregar materias al perfil</strong>
                        </div>

                        <div style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #eee' }}>
                            <input
                                type="text"
                                placeholder="🔍 Buscar por nombre o programa..."
                                value={busqueda}
                                onChange={e => setBusqueda(e.target.value)}
                                style={{ width: '100%', padding: '0.4rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.82rem', boxSizing: 'border-box' }}
                            />
                        </div>

                        <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                            {catalogo.length === 0 ? (
                                <p style={{ padding: '1rem 1.5rem', color: '#636466', fontSize: '0.85rem', margin: 0 }}>
                                    {busqueda ? 'Sin resultados.' : 'Todas las materias ya están en el perfil.'}
                                </p>
                            ) : catalogo.map(m => (
                                <div key={m.id} style={{ padding: '0.55rem 1.5rem', borderBottom: '1px solid #f5f5f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <span style={{ fontSize: '0.85rem' }}>{m.nombre}</span>
                                        <div style={{ fontSize: '0.7rem', color: '#636466', marginTop: '0.1rem' }}>
                                            {m.cuatrimestre?.programa?.nombre || ''} · {m.horasSemanales}h/sem
                                        </div>
                                    </div>
                                    <button onClick={() => agregarMateria(m.id)}
                                        style={{ padding: '0.2rem 0.6rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                                        + Agregar
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
