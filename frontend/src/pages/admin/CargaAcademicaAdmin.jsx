import { useState, useEffect } from 'react'
import axios from 'axios'
import CargaAcademica from '../coordinador/CargaAcademica'

const colorEstado = (estado) => ({
    ABIERTO:               { bg: '#e8f4f8', color: '#3D7B93' },
    CERRADO:               { bg: '#f0f0f0', color: '#636466' },
    REAPERTURA_SOLICITADA: { bg: '#fff3cd', color: '#856404' },
}[estado] || { bg: '#eee', color: '#636466' })

export default function CargaAcademicaAdmin({ onVolver }) {
    const [coordinaciones, setCoordinaciones] = useState([])
    const [cargando,       setCargando]       = useState(true)
    const [periodoSel,     setPeriodoSel]     = useState(null)
    const [filtroCarrera,  setFiltroCarrera]  = useState(null)  // null = todas

    useEffect(() => {
        axios.get('http://localhost:3000/api/coordinaciones')
            .then(res => setCoordinaciones(res.data))
            .finally(() => setCargando(false))
    }, [])

    // Periodos únicos, más reciente primero
    const periodos = Object.values(
        coordinaciones.reduce((acc, c) => {
            if (!acc[c.periodoId]) acc[c.periodoId] = c.periodo
            return acc
        }, {})
    ).sort((a, b) => b.id - a.id)

    // Coordinaciones del periodo seleccionado
    const coordsPeriodo = coordinaciones
        .filter(c => c.periodoId === periodoSel?.id)
        .sort((a, b) => a.programa.nombre.localeCompare(b.programa.nombre))

    const coordsVisible = filtroCarrera
        ? coordsPeriodo.filter(c => c.id === filtroCarrera)
        : coordsPeriodo

    if (cargando) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            {/* Header */}
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {periodoSel && (
                        <button onClick={() => { setPeriodoSel(null); setFiltroCarrera(null) }}
                            style={{ padding: '0.4rem 0.8rem', backgroundColor: 'rgba(0,0,0,0.15)', color: '#221F20', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                            ← Periodos
                        </button>
                    )}
                    <h2 style={{ margin: 0 }}>
                        📋 Carga académica
                        {periodoSel && <span style={{ fontWeight: 'normal', fontSize: '1rem', marginLeft: '0.75rem' }}>— {periodoSel.nombre}</span>}
                    </h2>
                </div>
                <button onClick={onVolver}
                    style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <div style={{ padding: '2rem' }}>

                {/* ── Selector de periodos ── */}
                {!periodoSel && (
                    <>
                        <p style={{ color: '#636466', marginTop: 0, marginBottom: '1.5rem' }}>
                            Selecciona un periodo para ver la carga académica de todas sus carreras.
                        </p>
                        {periodos.length === 0 && (
                            <p style={{ color: '#aaa' }}>No hay periodos con coordinaciones registradas.</p>
                        )}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                            {periodos.map(p => {
                                const total = coordinaciones.filter(c => c.periodoId === p.id).length
                                return (
                                    <div key={p.id}
                                        onClick={() => setPeriodoSel(p)}
                                        style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 6px rgba(0,0,0,0.08)', padding: '1.5rem', cursor: 'pointer', border: '2px solid transparent', transition: 'border-color 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = '#FCB814'}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'transparent'}>
                                        <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '0.4rem' }}>{p.nombre}</div>
                                        <div style={{ fontSize: '0.82rem', color: '#636466' }}>{total} carrera{total !== 1 ? 's' : ''}</div>
                                        <div style={{ marginTop: '1rem', display: 'inline-block', padding: '0.3rem 0.8rem', backgroundColor: '#FCB814', borderRadius: '0.4rem', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                            Ver carga →
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </>
                )}

                {/* ── Coordinaciones del periodo ── */}
                {periodoSel && (
                    <>
                        {/* Filtros por carrera */}
                        <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.06)', padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.8rem', color: '#636466', fontWeight: 'bold', marginRight: '0.25rem' }}>Carrera:</span>
                            <button
                                onClick={() => setFiltroCarrera(null)}
                                style={{ padding: '0.35rem 0.9rem', fontSize: '0.8rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold',
                                    backgroundColor: filtroCarrera === null ? '#221F20' : '#eee',
                                    color:           filtroCarrera === null ? 'white'   : '#636466' }}>
                                Todas ({coordsPeriodo.length})
                            </button>
                            {coordsPeriodo.map(c => (
                                <button key={c.id}
                                    onClick={() => setFiltroCarrera(c.id)}
                                    style={{ padding: '0.35rem 0.9rem', fontSize: '0.8rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold',
                                        backgroundColor: filtroCarrera === c.id ? '#FCB814' : '#eee',
                                        color:           filtroCarrera === c.id ? '#221F20' : '#636466' }}>
                                    {c.programa.nombre}
                                    {c.programa.tsu && <span style={{ marginLeft: '0.35rem', fontSize: '0.68rem', opacity: 0.7 }}>TSU</span>}
                                </button>
                            ))}
                        </div>

                        {/* Sección por carrera */}
                        {coordsVisible.map(coord => {
                            const estadoStyle = colorEstado(coord.estado)
                            return (
                                <div key={coord.id} style={{ marginBottom: '2.5rem' }}>

                                    {/* Separador / cabecera de carrera */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                                        <h3 style={{ margin: 0, fontSize: '1rem' }}>{coord.programa.nombre}</h3>
                                        {coord.programa.tsu && (
                                            <span style={{ fontSize: '0.7rem', backgroundColor: '#3D7B93', color: 'white', padding: '0.15rem 0.4rem', borderRadius: '0.3rem', fontWeight: 'bold' }}>TSU</span>
                                        )}
                                        <span style={{ fontSize: '0.75rem', backgroundColor: estadoStyle.bg, color: estadoStyle.color, padding: '0.2rem 0.5rem', borderRadius: '0.35rem', fontWeight: 'bold' }}>
                                            {coord.estado.replace(/_/g, ' ')}
                                        </span>
                                        <span style={{ fontSize: '0.78rem', color: '#636466', marginLeft: 'auto' }}>
                                            {coord.coordinador.nombre} · {coord.coordinador.email}
                                        </span>
                                    </div>

                                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 6px rgba(0,0,0,0.06)', overflow: 'hidden', borderTop: '3px solid #FCB814' }}>
                                        <CargaAcademica coordinacion={coord} sinHeader />
                                    </div>
                                </div>
                            )
                        })}
                    </>
                )}
            </div>
        </div>
    )
}
