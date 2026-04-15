import { useState, useEffect } from 'react'
import axios from 'axios'
import { PeriodoSelector, BannerSoloLectura } from '../../components/PeriodoSelector'

const colorTipo = (tipo) => ({
    NORMAL:     '#FCB814',
    MULTIMEDIA: '#3D7B93',
    MULTIUSOS:  '#81C99C'
}[tipo] || '#ccc')

export default function Aulas({ coordinacion, coordinaciones = [], onVolver }) {
    const allCoords  = coordinaciones.length > 0 ? coordinaciones : [coordinacion]
    const [coordSel, setCoordSel] = useState(allCoords[0])
    const soloLectura = coordSel.estado !== 'ABIERTO'

    const [todosLosSalones, setTodosLosSalones] = useState([])
    const [seleccionados,   setSeleccionados]   = useState(new Set())
    const [guardando,       setGuardando]       = useState(false)
    const [cargando,        setCargando]        = useState(true)
    const [ok,              setOk]              = useState('')
    const [busqueda,        setBusqueda]        = useState('')

    const cargar = async () => {
        setCargando(true)
        try {
            const [todos, asignados] = await Promise.all([
                axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/salones`),
                axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/salones-asignados`)
            ])
            setTodosLosSalones(todos.data)
            setSeleccionados(new Set(asignados.data.map(r => r.salonId)))
        } catch (e) {
            console.error(e)
        } finally {
            setCargando(false)
        }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { cargar() }, [coordSel.id])

    const toggleSalon = (id) => {
        if (soloLectura) return
        setSeleccionados(prev => {
            const nuevo = new Set(prev)
            if (nuevo.has(id)) nuevo.delete(id)
            else nuevo.add(id)
            return nuevo
        })
        setOk('')
    }

    const guardar = async () => {
        if (soloLectura) return
        setGuardando(true)
        try {
            await axios.post(
                `http://localhost:3000/api/coordinaciones/${coordSel.id}/salones-asignados/bulk`,
                { salonIds: [...seleccionados] }
            )
            setOk('✔ Aulas guardadas')
        } catch {
            setOk('✗ Error al guardar')
        } finally {
            setGuardando(false)
        }
    }

    const porEdificio = todosLosSalones.reduce((acc, s) => {
        const ed = s.edificio?.nombre || 'Sin edificio'
        if (!acc[ed]) acc[ed] = []
        acc[ed].push(s)
        return acc
    }, {})

    const salonFiltrado = (s) =>
        s.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        s.tipo.toLowerCase().includes(busqueda.toLowerCase()) ||
        s.edificio?.nombre.toLowerCase().includes(busqueda.toLowerCase())

    if (cargando) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>🏫 Aulas</h2>
                <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                    ← Volver
                </button>
            </div>

            <PeriodoSelector coordinaciones={allCoords} coordSel={coordSel} onChange={c => { setCoordSel(c); setOk('') }} />

            <div style={{ padding: '2rem' }}>
                {soloLectura && <div style={{ marginBottom: '1rem' }}><BannerSoloLectura /></div>}

                <div style={{ backgroundColor: 'white', padding: '1rem 1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                    <input placeholder="Buscar por nombre, tipo o edificio..."
                        value={busqueda} onChange={e => setBusqueda(e.target.value)}
                        style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ccc', boxSizing: 'border-box' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: '0.85rem', color: '#636466' }}>{seleccionados.size} aulas seleccionadas</span>
                        {ok && <span style={{ fontSize: '0.85rem', color: ok.includes('✔') ? 'green' : 'red' }}>{ok}</span>}
                        {!soloLectura && (
                            <button onClick={guardar} disabled={guardando}
                                style={{ padding: '0.5rem 1.25rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                {guardando ? 'Guardando...' : 'Guardar'}
                            </button>
                        )}
                    </div>
                </div>

                {todosLosSalones.length === 0 && (
                    <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', textAlign: 'center', color: '#636466' }}>
                        No hay salones registrados en el catálogo.
                    </div>
                )}

                {Object.entries(porEdificio).map(([edificio, salones]) => {
                    const filtrados = salones.filter(salonFiltrado)
                    if (!filtrados.length) return null
                    return (
                        <div key={edificio} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>
                            <div style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #eee', backgroundColor: '#f9f9f9', borderRadius: '1rem 1rem 0 0' }}>
                                <strong>🏢 {edificio}</strong>
                                <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#636466' }}>
                                    {filtrados.filter(s => seleccionados.has(s.id)).length} / {filtrados.length} seleccionados
                                </span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
                                {filtrados.map(s => {
                                    const sel = seleccionados.has(s.id)
                                    return (
                                        <div key={s.id} onClick={() => toggleSalon(s.id)}
                                            style={{
                                                padding: '0.75rem 1rem', borderRadius: '0.75rem',
                                                border: sel ? '2px solid #FCB814' : '2px solid #eee',
                                                backgroundColor: sel ? '#FFF8E7' : 'white',
                                                cursor: soloLectura ? 'default' : 'pointer',
                                                opacity: soloLectura ? 0.85 : 1,
                                                transition: 'all 0.1s'
                                            }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                                                <strong style={{ fontSize: '0.9rem' }}>{s.nombre}</strong>
                                                {sel && <span style={{ fontSize: '0.8rem' }}>✔</span>}
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                <span style={{ fontSize: '0.7rem', backgroundColor: colorTipo(s.tipo), padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>{s.tipo}</span>
                                                <span style={{ fontSize: '0.7rem', backgroundColor: '#eee', padding: '0.15rem 0.4rem', borderRadius: '0.4rem' }}>{s.capacidad === 40 ? 'Grande' : 'Chica'}</span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
