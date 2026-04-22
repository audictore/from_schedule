import { useState, useEffect } from 'react'
import axios from 'axios'
import { exportarHorarios } from '../../utils/exportarHorarios'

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
    const [selectorAbierto, setSelectorAbierto] = useState(true)
    const [erroresAbierto,  setErroresAbierto]  = useState(false)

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
                { coordinacionIds: [...seleccionadas] },
                { timeout: 180000 }
            )
            setResultado(res.data)
            if (res.data.grupos?.length > 0)  setVistaGrupo(res.data.grupos[0])
            if (res.data.docentes?.length > 0) setVistaDocente(res.data.docentes[0])
            setTab('grupos')
            setSelectorAbierto(false)  // colapsar tras generar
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
        <div style={{ fontFamily: 'monospace', height: '100vh', backgroundColor: '#f5f5f5', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '0.4rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                <h2 style={{ margin: 0, fontSize: '1rem' }}>⚙️ Generar horarios</h2>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {resultado && (
                        <>
                            {[
                                { label: 'Grupos',   valor: resultado.grupos?.length || 0,   color: '#221F20' },
                                { label: 'Docentes', valor: resultado.docentes?.length || 0, color: '#221F20' },
                                { label: 'Huecos',   valor: resultado.huecos || 0,           color: resultado.huecos > 0 ? '#C0392B' : '#27AE60' },
                                { label: 'Sin asig', valor: resultado.errores?.length || 0,  color: resultado.errores?.length > 0 ? '#C0392B' : '#27AE60' },
                            ].map(s => (
                                <div key={s.label} style={{ backgroundColor: 'rgba(255,255,255,0.85)', padding: '0.2rem 0.55rem', borderRadius: '0.35rem', fontSize: '0.72rem', display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                                    <strong style={{ color: s.color }}>{s.valor}</strong>
                                    <span style={{ color: '#636466' }}>{s.label}</span>
                                </div>
                            ))}
                        </>
                    )}
                    <button onClick={onVolver} style={{ padding: '0.35rem 0.9rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.8rem' }}>← Volver</button>
                </div>
            </div>

            {/* Barra selector: modo expandido vs compacto */}
            {!resultado || selectorAbierto ? (
                <div style={{ backgroundColor: 'white', padding: '0.6rem 1rem', margin: '0.5rem 1rem 0', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', flexShrink: 0, maxHeight: resultado ? '38vh' : 'none', overflowY: 'auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <strong style={{ fontSize: '0.8rem' }}>Coordinaciones a incluir ({seleccionadas.size})</strong>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                            <button onClick={() => setSeleccionadas(new Set(coordinaciones.map(c => c.id)))}
                                style={{ padding: '0.25rem 0.6rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.35rem', cursor: 'pointer', fontSize: '0.72rem' }}>Todas</button>
                            <button onClick={() => setSeleccionadas(new Set())}
                                style={{ padding: '0.25rem 0.6rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.35rem', cursor: 'pointer', fontSize: '0.72rem' }}>Ninguna</button>
                            <button onClick={generar} disabled={seleccionadas.size === 0 || generando}
                                style={{ padding: '0.35rem 1rem', backgroundColor: seleccionadas.size > 0 && !generando ? '#FCB814' : '#ccc',
                                    border: 'none', borderRadius: '0.4rem', cursor: seleccionadas.size > 0 && !generando ? 'pointer' : 'not-allowed',
                                    fontWeight: 'bold', fontSize: '0.78rem' }}>
                                {generando ? '🧬 Evolucionando (~45s)...' : '🧬 Generar con genético'}
                            </button>
                            {resultado && (
                                <button onClick={() => setSelectorAbierto(false)}
                                    style={{ padding: '0.25rem 0.6rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.35rem', cursor: 'pointer', fontSize: '0.72rem' }}>▲ Colapsar</button>
                            )}
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.4rem' }}>
                        {coordinaciones.map(c => {
                            const sel = seleccionadas.has(c.id)
                            return (
                                <div key={c.id} onClick={() => toggleCoord(c.id)}
                                    style={{ padding: '0.4rem 0.6rem', borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.72rem',
                                        border: sel ? '2px solid #FCB814' : '2px solid #eee',
                                        backgroundColor: sel ? '#FFF8E7' : 'white' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ overflow: 'hidden' }}>
                                            <div style={{ fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.programa?.nombre}</div>
                                            <div style={{ color: '#636466', fontSize: '0.66rem' }}>{c.periodo?.nombre}</div>
                                        </div>
                                        {sel && <span style={{ color: '#FCB814', fontWeight: 'bold', marginLeft: '0.3rem' }}>✔</span>}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                    {error && <p style={{ color: '#F26649', marginTop: '0.5rem', fontSize: '0.75rem', margin: '0.5rem 0 0' }}>{error}</p>}
                </div>
            ) : (
                <div style={{ backgroundColor: 'white', padding: '0.35rem 1rem', margin: '0.4rem 1rem 0', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                    <span style={{ color: '#636466' }}>📋 {seleccionadas.size} coordinación(es) · resultados abajo</span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button onClick={() => setSelectorAbierto(true)}
                            style={{ padding: '0.25rem 0.7rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.35rem', cursor: 'pointer', fontSize: '0.72rem' }}>▼ Editar selección</button>
                        <button onClick={generar} disabled={generando}
                            style={{ padding: '0.25rem 0.9rem', backgroundColor: generando ? '#ccc' : '#FCB814', border: 'none', borderRadius: '0.35rem', cursor: generando ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.72rem' }}>
                            {generando ? '🧬 ...' : '🧬 Regenerar'}
                        </button>
                    </div>
                </div>
            )}

            {/* Errores colapsables */}
            {resultado?.errores?.length > 0 && (
                <div style={{ backgroundColor: '#FFF0EE', padding: '0.35rem 0.8rem', margin: '0.35rem 1rem 0', borderRadius: '0.5rem', border: '1px solid #F26649', flexShrink: 0 }}>
                    <div onClick={() => setErroresAbierto(!erroresAbierto)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem' }}>
                        <strong style={{ color: '#F26649' }}>⚠ {resultado.errores.length} no asignado(s)</strong>
                        <span style={{ color: '#F26649' }}>{erroresAbierto ? '▲' : '▼'}</span>
                    </div>
                    {erroresAbierto && (
                        <div style={{ marginTop: '0.3rem', maxHeight: '22vh', overflowY: 'auto' }}>
                            {resultado.errores.map((e, i) => {
                                const partes = e.split('⇒')
                                const datos  = partes[0]?.trim()
                                const razon  = partes[1]?.trim()
                                return (
                                    <div key={i} style={{ fontSize: '0.72rem', marginTop: '0.2rem', padding: '0.3rem 0.5rem', backgroundColor: 'white', borderRadius: '0.3rem', borderLeft: '3px solid #F26649' }}>
                                        <div style={{ color: '#221F20' }}>{datos}</div>
                                        {razon && (
                                            <div style={{ color: '#C0392B', marginTop: '0.15rem', fontWeight: 'bold', fontSize: '0.7rem' }}>
                                                💡 Motivo: {razon}
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Resultado */}
            {resultado && (
                <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '0.5rem 1rem 0.75rem' }}>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexShrink: 0, gap: '0.5rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: '0.3rem' }}>
                            <button onClick={() => setTab('grupos')} style={{ padding: '0.3rem 0.8rem', backgroundColor: tab === 'grupos' ? '#FCB814' : '#eee', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.75rem' }}>
                                👥 Grupos ({resultado.grupos?.length})
                            </button>
                            <button onClick={() => setTab('docentes')} style={{ padding: '0.3rem 0.8rem', backgroundColor: tab === 'docentes' ? '#FCB814' : '#eee', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.75rem' }}>
                                👨‍🏫 Docentes ({resultado.docentes?.length})
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.7rem', color: '#636466', marginRight: '0.2rem' }}>Descargar:</span>
                            <button onClick={() => exportarHorarios(resultado, 'grupos')}
                                style={{ padding: '0.3rem 0.7rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.72rem', color: '#221F20' }}>
                                ⬇ Grupos
                            </button>
                            <button onClick={() => exportarHorarios(resultado, 'docentes')}
                                style={{ padding: '0.3rem 0.7rem', backgroundColor: '#8781BD', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.72rem', color: 'white' }}>
                                ⬇ Docentes
                            </button>
                            <button onClick={() => exportarHorarios(resultado, 'salones')}
                                style={{ padding: '0.3rem 0.7rem', backgroundColor: '#3D7B93', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.72rem', color: 'white' }}>
                                ⬇ Salones
                            </button>
                            <button onClick={() => exportarHorarios(resultado, 'todo')}
                                style={{ padding: '0.3rem 0.7rem', backgroundColor: '#221F20', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.72rem', color: 'white' }}>
                                ⬇ Todo
                            </button>
                            <input placeholder="Buscar..." value={busqueda} onChange={e => setBusqueda(e.target.value)}
                                style={{ padding: '0.3rem 0.6rem', borderRadius: '0.4rem', border: '1px solid #ccc', fontSize: '0.75rem', width: '140px', fontFamily: 'monospace', marginLeft: '0.4rem' }} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '0.75rem', flex: 1, minHeight: 0 }}>
                        <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', overflowY: 'auto' }}>
                            {tab === 'grupos' && gruposFiltrados.map(g => (
                                <div key={g.id} onClick={() => setVistaGrupo(g)}
                                    style={{ padding: '0.45rem 0.7rem', borderBottom: '1px solid #f0f0f0', cursor: 'pointer',
                                        backgroundColor: vistaGrupo?.id === g.id ? '#FFF8E7' : 'white',
                                        borderLeft: vistaGrupo?.id === g.id ? '3px solid #FCB814' : '3px solid transparent' }}>
                                    <div style={{ fontWeight: 'bold', fontSize: '0.76rem' }}>{g.nombre}</div>
                                    <div style={{ fontSize: '0.66rem', color: '#636466' }}>{g.turno}</div>
                                </div>
                            ))}
                            {tab === 'docentes' && docentesFiltrados.map(d => (
                                <div key={d.id} onClick={() => setVistaDocente(d)}
                                    style={{ padding: '0.45rem 0.7rem', borderBottom: '1px solid #f0f0f0', cursor: 'pointer',
                                        backgroundColor: vistaDocente?.id === d.id ? '#FFF8E7' : 'white',
                                        borderLeft: vistaDocente?.id === d.id ? '3px solid #FCB814' : '3px solid transparent' }}>
                                    <div style={{ fontWeight: 'bold', fontSize: '0.72rem' }}>{d.nombre}</div>
                                </div>
                            ))}
                        </div>

                        <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            {tab === 'grupos'   && vistaGrupo   && <TablaHorarioGrupo   data={vistaGrupo}   getColor={getColor} />}
                            {tab === 'docentes' && vistaDocente && <TablaHorarioDocente data={vistaDocente} getColor={getColor} />}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Rango de horas dinámico según slots con contenido ────────────────────
function calcularRangoHoras(data, campo) {
    const horasConContenido = []
    DIAS.forEach(dia => {
        (data.dias?.[dia] || []).forEach(s => {
            if (s[campo]) horasConContenido.push(s.hora ?? s.h)
        })
    })
    if (!horasConContenido.length) return Array.from({ length: 11 }, (_, i) => i + 7)
    const min = Math.min(...horasConContenido)
    const max = Math.max(...horasConContenido)
    return Array.from({ length: max - min + 1 }, (_, i) => i + min)
}

function TablaHorarioGrupo({ data, getColor }) {
    const horas = calcularRangoHoras(data, 'materia')
    return (
        <div style={{ padding: '0.5rem 0.75rem', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <h3 style={{ margin: '0 0 0.3rem', fontSize: '0.85rem' }}>
                {data.nombre}
                <span style={{ fontSize: '0.7rem', color: '#636466', fontWeight: 'normal', marginLeft: '0.4rem' }}>{data.turno}</span>
            </h3>
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', height: '100%', fontSize: '0.7rem', tableLayout: 'fixed' }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '0.25rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', width: '42px', fontSize: '0.65rem' }}>Hora</th>
                            {DIAS.map(d => <th key={d} style={{ padding: '0.25rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', fontSize: '0.68rem' }}>{DIAS_LABEL[d]}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {horas.map(h => (
                            <tr key={h}>
                                <td style={{ padding: '0.2rem', textAlign: 'center', border: '1px solid #eee', color: '#636466', fontWeight: 'bold', backgroundColor: '#f9f9f9', fontSize: '0.62rem' }}>{h}:00</td>
                                {DIAS.map(dia => {
                                    const slot  = data.dias?.[dia]?.find(s => s.hora === h)
                                    const mat   = slot?.materia
                                    const salon = slot?.salon
                                    const color = mat ? getColor(mat) : null
                                    return (
                                        <td key={dia} style={{ padding: '0.2rem 0.3rem', border: '1px solid #eee', backgroundColor: color ? color + '22' : 'white', verticalAlign: 'top', overflow: 'hidden' }}>
                                            {mat && (
                                                <div style={{ lineHeight: '1.1' }}>
                                                    <div style={{ fontWeight: 'bold', color: '#221F20', fontSize: '0.62rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mat.split('(')[0].trim()}</div>
                                                    <div style={{ color: '#636466', fontSize: '0.56rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mat.match(/\((.+)\)/)?.[1]}</div>
                                                    {salon && <div style={{ color: color, fontWeight: 'bold', fontSize: '0.55rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🏫 {salon}</div>}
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
    const horas = calcularRangoHoras(data, 'txt')
    return (
        <div style={{ padding: '0.5rem 0.75rem', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <h3 style={{ margin: '0 0 0.3rem', fontSize: '0.85rem' }}>{data.nombre}</h3>
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', height: '100%', fontSize: '0.7rem', tableLayout: 'fixed' }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '0.25rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', width: '42px', fontSize: '0.65rem' }}>Hora</th>
                            {DIAS.map(d => <th key={d} style={{ padding: '0.25rem', backgroundColor: '#f9f9f9', border: '1px solid #eee', fontSize: '0.68rem' }}>{DIAS_LABEL[d]}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {horas.map(h => (
                            <tr key={h}>
                                <td style={{ padding: '0.2rem', textAlign: 'center', border: '1px solid #eee', color: '#636466', fontWeight: 'bold', backgroundColor: '#f9f9f9', fontSize: '0.62rem' }}>{h}:00</td>
                                {DIAS.map(dia => {
                                    const slot  = data.dias?.[dia]?.find(s => s.h === h)
                                    const txt   = slot?.txt
                                    const salon = slot?.salon
                                    const color = txt ? getColor(txt) : null
                                    return (
                                        <td key={dia} style={{ padding: '0.2rem 0.3rem', border: '1px solid #eee', backgroundColor: color ? color + '22' : 'white', verticalAlign: 'top', overflow: 'hidden' }}>
                                            {txt && (
                                                <div style={{ lineHeight: '1.1' }}>
                                                    <div style={{ fontWeight: 'bold', fontSize: '0.62rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{txt.split('[')[0].trim()}</div>
                                                    <div style={{ color: '#636466', fontSize: '0.56rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{txt.match(/\[(.+)\]/)?.[1]}</div>
                                                    {salon && <div style={{ color: color, fontWeight: 'bold', fontSize: '0.55rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🏫 {salon}</div>}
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
