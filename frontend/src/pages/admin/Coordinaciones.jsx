import { useState, useEffect } from 'react'
import axios from 'axios'

const colorEstado = (estado) => ({
    ABIERTO:              '#FCB814',
    CERRADO:              '#81C99C',
    REAPERTURA_SOLICITADA:'#F26649'
}[estado] || '#ccc')

const FORM_INICIAL = {
    periodoId:            '',
    programaId:           '',
    nombreCoordinador:    '',
    emailCoordinador:     '',
    passwordCoordinador:  ''
}

export default function Coordinaciones({ onVolver }) {
    const [coordinaciones,  setCoordinaciones]  = useState([])
    const [periodos,        setPeriodos]        = useState([])
    const [programas,       setProgramas]       = useState([])
    const [coordinadores,   setCoordinadores]   = useState([])
    const [form,            setForm]            = useState(FORM_INICIAL)
    const [filtroperiodo,   setFiltroPeriodo]   = useState('')
    const [error,           setError]           = useState('')
    const [mostrarForm,     setMostrarForm]     = useState(false)
    const [reasignando,     setReasignando]     = useState(null)   // coordinacion.id siendo reasignado
    const [nuevoCoordId,    setNuevoCoordId]    = useState('')

    const cargar = async () => {
        const [c, p, pr] = await Promise.all([
            axios.get('http://localhost:3000/api/coordinaciones'),
            axios.get('http://localhost:3000/api/periodos'),
            axios.get('http://localhost:3000/api/programas'),
        ])
        setCoordinaciones(c.data)
        setPeriodos(p.data)
        setProgramas(pr.data)
        // coordinadores puede fallar si el backend aún no fue reiniciado — no bloquea lo demás
        axios.get('http://localhost:3000/api/auth/coordinadores')
            .then(r => setCoordinadores(r.data))
            .catch(() => {})
    }

    useEffect(() => { cargar() }, [])

    const guardar = async (e) => {
        e.preventDefault()
        setError('')
        try {
            await axios.post('http://localhost:3000/api/coordinaciones', form)
            setForm(FORM_INICIAL)
            setMostrarForm(false)
            cargar()
        } catch {
            setError('Error al crear coordinación. Verifica los datos.')
        }
    }

    const reasignar = async (id) => {
        if (!nuevoCoordId) return
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${id}/coordinador`, { coordinadorId: nuevoCoordId })
            setReasignando(null)
            setNuevoCoordId('')
            cargar()
        } catch {
            setError('Error al reasignar coordinador')
        }
    }

    const cambiarEstado = async (id, estado) => {
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${id}/estado`, { estado })
            cargar()
        } catch {
            setError('Error al cambiar estado')
        }
    }

    const eliminar = async (id) => {
        if (!confirm('¿Eliminar esta coordinación?')) return
        try {
            await axios.delete(`http://localhost:3000/api/coordinaciones/${id}`)
            cargar()
        } catch {
            setError('Error al eliminar')
        }
    }

    const coordinacionesFiltradas = filtroperiodo
        ? coordinaciones.filter(c => c.periodoId === parseInt(filtroperiodo))
        : coordinaciones

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📊 Coordinaciones</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <div style={{ padding: '2rem' }}>

                {/* Filtro y botón nuevo */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                    <select
                        value={filtroperiodo}
                        onChange={e => setFiltroPeriodo(e.target.value)}
                        style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', flex: 1 }}
                    >
                        <option value="">Todos los periodos</option>
                        {periodos.map(p => (
                            <option key={p.id} value={p.id}>{p.nombre}</option>
                        ))}
                    </select>
                    <button
                        onClick={() => setMostrarForm(!mostrarForm)}
                        style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                        {mostrarForm ? '✕ Cancelar' : '+ Nueva coordinación'}
                    </button>
                </div>

                {/* Formulario nueva coordinación */}
                {mostrarForm && (
                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>
                        <h3 style={{ marginTop: 0 }}>Nueva coordinación</h3>
                        <form onSubmit={guardar}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Periodo *</label>
                                    <select value={form.periodoId} onChange={e => setForm({ ...form, periodoId: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required>
                                        <option value="">Seleccionar...</option>
                                        {periodos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Programa *</label>
                                    <select value={form.programaId} onChange={e => setForm({ ...form, programaId: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required>
                                        <option value="">Seleccionar...</option>
                                        {programas.map(p => <option key={p.id} value={p.id}>{p.nombre} ({p.tipo})</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Nombre del coordinador *</label>
                                    <input value={form.nombreCoordinador} onChange={e => setForm({ ...form, nombreCoordinador: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required />
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Email del coordinador *</label>
                                    <input type="email" value={form.emailCoordinador} onChange={e => setForm({ ...form, emailCoordinador: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} required />
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Contraseña inicial</label>
                                    <input type="password" value={form.passwordCoordinador}
                                        onChange={e => setForm({ ...form, passwordCoordinador: e.target.value })}
                                        placeholder="Dejar vacío = 123456"
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                                </div>

                            </div>

                            {error && <p style={{ color: 'red', fontSize: '0.85rem', marginTop: '0.75rem' }}>{error}</p>}

                            <button type="submit" style={{ marginTop: '1rem', padding: '0.75rem 2rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                Crear coordinación
                            </button>
                        </form>
                    </div>
                )}

                {/* Lista de coordinaciones */}
                {coordinacionesFiltradas.length === 0 && (
                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <p style={{ color: '#636466' }}>No hay coordinaciones registradas.</p>
                    </div>
                )}

                {coordinacionesFiltradas.map(c => (
                    <div key={c.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem', padding: '1.25rem 1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                                    <strong>{c.programa?.nombre}</strong>
                                    <span style={{ fontSize: '0.75rem', backgroundColor: '#eee', padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>
                                        {c.programa?.tipo}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', backgroundColor: colorEstado(c.estado), padding: '0.2rem 0.5rem', borderRadius: '0.4rem', fontWeight: 'bold' }}>
                                        {c.estado}
                                    </span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#636466', marginBottom: '0.2rem' }}>
                                    📅 {c.periodo?.nombre}
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#636466' }}>
                                    👤 {c.coordinador?.nombre} — {c.coordinador?.email}
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                {c.estado === 'ABIERTO' && (
                                    <button onClick={() => cambiarEstado(c.id, 'CERRADO')}
                                        style={{ padding: '0.4rem 0.8rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                        Cerrar
                                    </button>
                                )}
                                {c.estado === 'CERRADO' && (
                                    <button onClick={() => cambiarEstado(c.id, 'ABIERTO')}
                                        style={{ padding: '0.4rem 0.8rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                        Reabrir
                                    </button>
                                )}
                                {c.estado === 'REAPERTURA_SOLICITADA' && (
                                    <button onClick={() => cambiarEstado(c.id, 'ABIERTO')}
                                        style={{ padding: '0.4rem 0.8rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                        ✔ Aprobar reapertura
                                    </button>
                                )}
                                <button onClick={() => eliminar(c.id)}
                                    style={{ padding: '0.4rem 0.8rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                    Eliminar
                                </button>
                                <button onClick={() => { setReasignando(c.id); setNuevoCoordId('') }}
                                    style={{ padding: '0.4rem 0.8rem', backgroundColor: '#8781BD', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                    👤 Reasignar
                                </button>
                                </div>

                                {/* Panel de reasignación inline */}
                                {reasignando === c.id && (
                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.25rem' }}>
                                        <select value={nuevoCoordId} onChange={e => setNuevoCoordId(e.target.value)}
                                            style={{ padding: '0.35rem 0.5rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.8rem', flex: 1 }}>
                                            <option value="">Seleccionar coordinador...</option>
                                            {coordinadores.map(u => (
                                                <option key={u.id} value={u.id}>{u.nombre} — {u.email}</option>
                                            ))}
                                        </select>
                                        <button onClick={() => reasignar(c.id)}
                                            style={{ padding: '0.35rem 0.7rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                            ✔ Aplicar
                                        </button>
                                        <button onClick={() => setReasignando(null)}
                                            style={{ padding: '0.35rem 0.5rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                            ✕
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}