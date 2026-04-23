import { useState, useEffect } from 'react'
import axios from 'axios'

const DIAS       = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const DIAS_LABEL = { lunes: 'Lun', martes: 'Mar', miercoles: 'Mié', jueves: 'Jue', viernes: 'Vie', sabado: 'Sáb' }

const COLORES = [
    '#FCB814','#3D7B93','#81C99C','#8781BD','#F26649','#636466',
    '#E8A0BF','#B5D5C5','#FFC300','#DAF7A6','#C0392B','#2E86C1',
    '#8E44AD','#16A085','#D35400','#2C3E50','#27AE60','#E74C3C'
]

export default function GenerarHorarios({ onVolver }) {
    const [coordinaciones, setCoordinaciones] = useState([])
    const [seleccionadas,  setSeleccionadas]  = useState(new Set())
    const [generando,      setGenerando]      = useState(false)
    const [resultado,      setResultado]      = useState(null)
    const [error,          setError]          = useState('')
    const [vistaGrupo,     setVistaGrupo]     = useState(null)
    const [vistaDocente,   setVistaDocente]   = useState(null)
    const [tab,            setTab]            = useState('grupos')
    const [busqueda,       setBusqueda]       = useState('')

    useEffect(() => {
        axios.get('http://localhost:3000/api/coordinaciones').then(res => setCoordinaciones(res.data))
    }, [])

    const toggleCoord = (id) => {
        setSeleccionadas(prev => {
            const nuevo = new Set(prev)
            if (nuevo.has(id)) nuevo.delete(id)
            else nuevo.add(id)
            return nuevo
        })
        setResultado(null)
        setError('')
    }

    const generar = async () => {
        if (seleccionadas.size === 0) return
        setGenerando(true)
        setError('')
        setResultado(null)
        try {
            const res = await axios.post(
                'http://localhost:3000/api/coordinaciones/generar-horarios-global',
                { coordinacionIds: [...seleccionadas] }
            )
            setResultado(res.data)
            if (res.data.grupos?.length > 0)  setVistaGrupo(res.data.grupos[0])
            if (res.data.docentes?.length > 0) setVistaDocente(res.data.docentes[0])
            setTab('grupos')
        } catch {
            setError('Error al generar — verifica que las coordinaciones tengan carga académica, disponibilidades y salones registrados')
        } finally {
            setGenerando(false)
        }
    }

    const mapaColores = {}
    let colorIdx = 0
    const getColor = (texto) => {
        if (!texto) return null
        const clave = texto.split('(')[0].trim()
        if (!mapaColores[clave]) mapaColores[clave] = COLORES[colorIdx++ % COLORES.length]
        return mapaColores[clave]
    }

    const gruposFiltrados   = resultado?.grupos?.filter(g => g.nombre.toLowerCase().includes(busqueda.toLowerCase())) || []
    const docentesFiltrados = resultado?.docentes?.filter(d => d.nombre.toLowerCase().includes(busqueda.toLowerCase())) || []

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>⚙️ Generar horarios</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>← Volver</button>
            </div>

            <div style={{ padding: '2rem' }}>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <strong>Seleccionar coordinaciones a incluir</strong>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button onClick={() => setSeleccionadas(new Set(coordinaciones.map(c => c.id)))}
                                style={{ padding: '0.35rem 0.75rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                Todas
                            </button>
                            <button onClick={() => setSeleccionadas(new Set())}
                                style={{ padding: '0.35rem 0.75rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                                Ninguna
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                        {coordinaciones.map(c => {
                            const sel = seleccionadas.has(c.id)
                            return (
                                <div key={c.id} onClick={() => toggleCoord(c.id)}
                                    style={{
                                        padding: '0.75rem 1rem', borderRadius: '0.75rem', cursor: 'pointer',
                                        border: sel ? '2px solid #FCB814' : '2px solid #eee',
                                        backgroundColor: sel ? '#FFF8E7' : 'white'
                                    }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{c.programa?.nombre}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#636466' }}>{c.periodo?.nombre}</div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <span style={{ fontSize: '0.72rem', backgroundColor: c.estado === 'CERRADO' ? '#81C99C' : '#FCB814', padding: '0.15rem 0.4rem', borderRadius: '0.3rem' }}>
                                                {c.estado}
                                            </span>
                                            {sel && <span style={{ color: '#FCB814', fontWeight: 'bold' }}>✔</span>}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85rem', color: '#636466' }}>
                            {seleccionadas.size} coordinación(es) seleccionada(s)
                        </span>
                        <button onClick={generar} disabled={seleccionadas.size === 0 || generando}
                            style={{
                                padding: '0.75rem 2rem',
                                backgroundColor: seleccionadas.size > 0 && !generando ? '#FCB814' : '#ccc',
                                border: 'none', borderRadius: '0.5rem',
                                cursor: seleccionadas.size > 0 && !generando ? 'pointer' : 'not-allowed',
                                fontWeight: 'bold', fontSize: '0.95rem'
                            }}>
                            {generando ? '⏳ Generando (~9s)...' : '▶ Generar horarios'}
                        </button>
                    </div>
                    {error && <p style={{ color: '#F26649', marginTop: '1rem', fontSize: '0.85rem' }}>{error}</p>}
                </div>

                {resultado && (
                    <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                            {[
                                { label: 'Grupos',       valor: resultado.grupos?.length || 0,   color: '#FCB814' },
                                { label: 'Docentes',     valor: resultado.docentes?.length || 0, color: '#3D7B93' },
                                { label: 'Huecos',       valor: resultado.huecos || 0,           color: resultado.huecos > 0 ? '#F26649' : '#81C99C' },
                                { label: 'No asignados', valor: resultado.errores?.length || 0,  color: resultado.errores?.length > 0 ? '#F26649' : '#81C99C' },
                            ].map(s => (
                                <div key={s.label} style={{ backgroundColor: 'white', padding: '1rem 1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', textAlign: 'center' }}>
                                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: s.color }}>{s.valor}</div>
                                    <div style={{ fontSize: '0.85rem', color: '#636466' }}>{s.label}</div>
                                </div>
                            ))}
                        </div>

                        {resultado.errores?.length > 0 && (
                            <div style={{ backgroundColor: '#FFF0EE', padding: '1rem 1.5rem', borderRadius: '1rem', marginBottom: '1.5rem', border: '1px solid #F26649' }}>
                                <strong style={{ color: '#F26649' }}>⚠ No asignados:</strong>
                                {resultado.errores.map((e, i) => <div key={i} style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>{e}</div>)}
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button onClick={() => setTab('grupos')} style={{ padding: '0.5rem 1rem', backgroundColor: tab === 'grupos' ? '#FCB814' : '#eee', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    👥 Grupos ({resultado.grupos?.length})
                                </button>
                                <button onClick={() => setTab('docentes')} style={{ padding: '0.5rem 1rem', backgroundColor: tab === 'docentes' ? '#FCB814' : '#eee', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    👨‍🏫 Docentes ({resultado.docentes?.length})
                                </button>
                            </div>
                            <input placeholder="Buscar..." value={busqueda} onChange={e => setBusqueda(e.target.value)}
                                style={{ padding: '0.4rem 0.75rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.85rem', width: '200px' }} />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '1.5rem' }}>
                            <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', maxHeight: '70vh', overflowY: 'auto' }}>
                                {tab === 'grupos' && gruposFiltrados.map(g => (
                                    <div key={g.id} onClick={() => setVistaGrupo(g)}
                                        style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #f0f0f0', cursor: 'pointer',
                                            backgroundColor: vistaGrupo?.id === g.id ? '#FFF8E7' : 'white',
                                            borderLeft: vistaGrupo?.id === g.id ? '4px solid #FCB814' : '4px solid transparent' }}>
                                        <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{g.nombre}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#636466' }}>{g.turno}</div>
                                    </div>
                                ))}
                                {tab === 'docentes' && docentesFiltrados.map(d => (
                                    <div key={d.id} onClick={() => setVistaDocente(d)}
                                        style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #f0f0f0', cursor: 'pointer',
                                            backgroundColor: vistaDocente?.id === d.id ? '#FFF8E7' : 'white',
                                            borderLeft: vistaDocente?.id === d.id ? '4px solid #FCB814' : '4px solid transparent' }}>
                                        <div style={{ fontWeight: 'bold', fontSize: '0.82rem' }}>{d.nombre}</div>
                                    </div>
                                ))}
                            </div>

                            <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'auto' }}>
                                {tab === 'grupos'   && vistaGrupo   && <TablaHorarioGrupo   data={vistaGrupo}   getColor={getColor} />}
                                {tab === 'docentes' && vistaDocente && <TablaHorarioDocente data={vistaDocente} getColor={getColor} />}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

function TablaHorarioGrupo({ data, getColor }) {
    const horas = Array.from({ length: 15 }, (_, i) => i + 7)
    return (
        <div style={{ padding: '1rem' }}>
            <h3 style={{ marginTop: 0 }}>
                {data.nombre}
                <span style={{ fontSize: '0.8rem', color: '#636466', fontWeight: 'normal', marginLeft: '0.5rem' }}>{data.turno}</span>
            </h3>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.75rem' }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '0.4rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', width: '50px' }}>Hora</th>
                            {DIAS.map(d => <th key={d} style={{ padding: '0.4rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', minWidth: '120px' }}>{DIAS_LABEL[d]}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {horas.map(h => (
                            <tr key={h}>
                                <td style={{ padding: '0.4rem', textAlign: 'center', border: '1px solid #eee', color: '#636466', fontWeight: 'bold', backgroundColor: '#f9f9f9' }}>{h}:00</td>
                                {DIAS.map(dia => {
                                    const slot  = data.dias?.[dia]?.find(s => s.hora === h)
                                    const mat   = slot?.materia
                                    const salon = slot?.salon
                                    const color = mat ? getColor(mat) : null
                                    return (
                                        <td key={dia} style={{ padding: '0.3rem', border: '1px solid #eee', backgroundColor: color ? color + '22' : 'white', verticalAlign: 'top' }}>
                                            {mat && (
                                                <div style={{ fontSize: '0.7rem', lineHeight: '1.3' }}>
                                                    <div style={{ fontWeight: 'bold', color: '#221F20' }}>{mat.split('(')[0].trim()}</div>
                                                    <div style={{ color: '#636466', fontSize: '0.65rem' }}>{mat.match(/\((.+)\)/)?.[1]}</div>
                                                    {salon && <div style={{ color: color, fontWeight: 'bold', fontSize: '0.65rem', marginTop: '0.1rem' }}>🏫 {salon}</div>}
                                                </div>
                                            )}
                                        </td>
                                    )
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

function TablaHorarioDocente({ data, getColor }) {
    const horas = Array.from({ length: 15 }, (_, i) => i + 7)
    return (
        <div style={{ padding: '1rem' }}>
            <h3 style={{ marginTop: 0 }}>{data.nombre}</h3>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.75rem' }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '0.4rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', width: '50px' }}>Hora</th>
                            {DIAS.map(d => <th key={d} style={{ padding: '0.4rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', minWidth: '120px' }}>{DIAS_LABEL[d]}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {horas.map(h => (
                            <tr key={h}>
                                <td style={{ padding: '0.4rem', textAlign: 'center', border: '1px solid #eee', color: '#636466', fontWeight: 'bold', backgroundColor: '#f9f9f9' }}>{h}:00</td>
                                {DIAS.map(dia => {
                                    const slot  = data.dias?.[dia]?.find(s => s.h === h)
                                    const txt   = slot?.txt
                                    const salon = slot?.salon
                                    const color = txt ? getColor(txt) : null
                                    return (
                                        <td key={dia} style={{ padding: '0.3rem', border: '1px solid #eee', backgroundColor: color ? color + '22' : 'white', verticalAlign: 'top' }}>
                                            {txt && (
                                                <div style={{ fontSize: '0.7rem', lineHeight: '1.3' }}>
                                                    <div style={{ fontWeight: 'bold' }}>{txt.split('[')[0].trim()}</div>
                                                    <div style={{ color: '#636466', fontSize: '0.65rem' }}>{txt.match(/\[(.+)\]/)?.[1]}</div>
                                                    {salon && <div style={{ color: color, fontWeight: 'bold', fontSize: '0.65rem', marginTop: '0.1rem' }}>🏫 {salon}</div>}
                                                </div>
                                            )}
                                        </td>
                                    )
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}