import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'

const ESTANDAR_PTC = 40

const COLS = [
    { key: 'horasClase',         label: 'Clase',        auto: false, editable: true  },
    { key: 'horasTutoria',       label: 'Tutoría',      auto: false, editable: true  },
    { key: 'horasInvestigacion', label: 'Investigación',auto: false },
    { key: 'horasGestion',       label: 'Gestión',      auto: false },
    { key: 'horasAsesorias',     label: 'Asesorías',    auto: false },
    { key: 'alumnosEstadia',     label: 'Alumnos Est.', auto: false, esAlumnos: true },
    { key: 'horasEstadia',       label: 'Estadía (h)',  auto: true  },
    { key: 'horasPreparacion',   label: 'Preparación',  auto: false },
    { key: 'horasClaseMinimas',  label: 'Mín. Clase',   auto: false, soloTipos: ['PTC','COORDINADOR','ADMINISTRATIVO'] },
    { key: 'horasClaseMaximas',  label: 'Máx. Clase',   auto: false, soloTipos: ['PTC','COORDINADOR','ADMINISTRATIVO'] },
]

const TIPOS = ['PA', 'PTC', 'ADMINISTRATIVO', 'COORDINADOR']

const colorTotal = (total, estandar) => {
    if (!estandar) return '#221F20'
    if (total === estandar) return '#81C99C'
    if (total > estandar)   return '#F26649'
    return '#FCB814'
}

const minimoSeguroSocial = (grado) => ({
    DOCTORADO:    19,
    MAESTRIA:     21,
    LICENCIATURA: 23
}[grado] || 23)

const colorTipo = (tipo) => ({
    PA:             '#FCB814',
    PTC:            '#3D7B93',
    ADMINISTRATIVO: '#8781BD',
    COORDINADOR:    '#81C99C'
}[tipo] || '#ccc')

export default function TablaHoras({ coordinacion, onCargaActualizada }) {
    const [datos,       setDatos]       = useState([])
    const [editando,    setEditando]    = useState({})
    const [guardando,   setGuardando]   = useState(new Set())
    const [ajustando,   setAjustando]   = useState(new Set())
    const [cargando,    setCargando]    = useState(true)
    const [confirmar,   setConfirmar]   = useState(null) // { docenteId, campo, valorNuevo, valorActual }

    // Filtros
    const [filtroTipos, setFiltroTipos] = useState(new Set(TIPOS))
    const [filtroSS,    setFiltroSS]    = useState('todos')
    const [filtroMin,   setFiltroMin]   = useState('todos')
    const [filtroMax,   setFiltroMax]   = useState('todos')
    const [busqueda,    setBusqueda]    = useState('')

    // Ordenamiento
    const [ordenCol,    setOrdenCol]    = useState('nombre')
    const [ordenDir,    setOrdenDir]    = useState('asc')

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const res = await axios.get(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga-horas`)
            setDatos(res.data)
        } catch { console.error('Error al cargar horas') }
        finally { setCargando(false) }
    }, [coordinacion.id])

    useEffect(() => { cargar() }, [cargar])

    const cambiarValor = (docenteId, campo, valor) => {
        setEditando(prev => ({ ...prev, [`${docenteId}_${campo}`]: valor }))
    }

    const getValor = (docente, campo) => {
        const key = `${docente.docenteId}_${campo}`
        return editando[key] !== undefined ? editando[key] : docente[campo]
    }

    // Al hacer blur en horas clase o tutoría — pedir confirmación si el valor bajó
    const handleBlurAjuste = (docente, campo, valorNuevo) => {
        const nuevo = parseInt(valorNuevo) || 0
        const valorActual = parseInt(docente[campo]) || 0
        console.log('blur:', campo, 'nuevo:', nuevo, 'actual:', valorActual)
        if (nuevo < valorActual) {
            setConfirmar({ docenteId: docente.docenteId, campo, valorNuevo: nuevo, valorActual, nombre: docente.nombre })
        } else {
            // Si subió o es igual, limpiar el estado de edición
            setEditando(prev => {
                const n = { ...prev }
                delete n[`${docente.docenteId}_${campo}`]
                return n
            })
        }
    }

    const ejecutarAjuste = async () => {
        if (!confirmar) return
        const { docenteId, campo, valorNuevo } = confirmar
        setAjustando(prev => new Set([...prev, docenteId]))
        try {
            const payload = {}
            if (campo === 'horasClase')   payload.horasClaseObjetivo   = valorNuevo
            if (campo === 'horasTutoria') payload.horasTutoriaObjetivo = valorNuevo

            await axios.put(
                `http://localhost:3000/api/coordinaciones/${coordinacion.id}/ajustar-horas/${docenteId}`,
                payload
            )
            setConfirmar(null)
            setEditando(prev => {
                const nuevo = { ...prev }
                delete nuevo[`${docenteId}_${campo}`]
                return nuevo
            })
            await cargar()
            if (onCargaActualizada) onCargaActualizada()
        } catch { console.error('Error al ajustar') }
        finally { setAjustando(prev => { const s = new Set(prev); s.delete(docenteId); return s }) }
    }

    const cancelarAjuste = () => {
        if (!confirmar) return
        setEditando(prev => {
            const nuevo = { ...prev }
            delete nuevo[`${confirmar.docenteId}_${confirmar.campo}`]
            return nuevo
        })
        setConfirmar(null)
    }

    const guardarDocente = async (docente) => {
        const docenteId = docente.docenteId
        setGuardando(prev => new Set([...prev, docenteId]))
        try {
            const payload = {
                horasInvestigacion: parseInt(getValor(docente, 'horasInvestigacion')) || 0,
                horasGestion:       parseInt(getValor(docente, 'horasGestion'))       || 0,
                horasAsesorias:     parseInt(getValor(docente, 'horasAsesorias'))     || 0,
                alumnosEstadia:     parseInt(getValor(docente, 'alumnosEstadia'))     || 0,
                horasPreparacion:   parseInt(getValor(docente, 'horasPreparacion'))   || 0,
                horasClaseMinimas:  parseInt(getValor(docente, 'horasClaseMinimas'))  || 0,
                horasClaseMaximas:  parseInt(getValor(docente, 'horasClaseMaximas'))  || 0,
            }
            await axios.put(
                `http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga-horas/${docenteId}`,
                payload
            )
            setEditando(prev => {
                const nuevo = { ...prev }
                Object.keys(nuevo).forEach(k => {
                    if (k.startsWith(`${docenteId}_`) &&
                        !['horasClase','horasTutoria'].some(c => k === `${docenteId}_${c}`)) {
                        delete nuevo[k]
                    }
                })
                return nuevo
            })
            await cargar()
            if (onCargaActualizada) onCargaActualizada()
        } catch { console.error('Error al guardar') }
        finally { setGuardando(prev => { const s = new Set(prev); s.delete(docenteId); return s }) }
    }

    const tieneEdiciones = (docente) =>
        Object.keys(editando).some(k =>
            k.startsWith(`${docente.docenteId}_`) &&
            !['horasClase','horasTutoria'].some(c => k === `${docente.docenteId}_${c}`)
        )

    const toggleTipo = (tipo) => {
        setFiltroTipos(prev => {
            const nuevo = new Set(prev)
            if (nuevo.has(tipo)) nuevo.delete(tipo)
            else nuevo.add(tipo)
            return nuevo
        })
    }

    const ordenar = (col) => {
        if (ordenCol === col) setOrdenDir(d => d === 'asc' ? 'desc' : 'asc')
        else { setOrdenCol(col); setOrdenDir('asc') }
    }

    const getValorOrden = (d, col) => {
        if (col === 'nombre') return d.nombre.toLowerCase()
        if (col === 'tipo')   return d.tipo
        if (col === 'total')  return d.horasClase + d.horasTutoria
        return d[col] || 0
    }

    const datosFiltrados = datos
        .filter(d => filtroTipos.has(d.tipo))
        .filter(d => busqueda === '' || d.nombre.toLowerCase().includes(busqueda.toLowerCase()))
        .filter(d => {
            if (filtroSS === 'todos') return true
            if (d.tipo !== 'PA') return true
            const min   = minimoSeguroSocial(d.gradoAcademico)
            const total = d.horasClase + d.horasTutoria
            return filtroSS === 'cumple' ? total >= min : total < min
        })
        .filter(d => {
            if (filtroMin === 'todos') return true
            if (d.tipo === 'PA') return true
            const min = d.horasClaseMinimas || 0
            if (min === 0) return true
            return filtroMin === 'cumple' ? d.horasClase >= min : d.horasClase < min
        })
        .filter(d => {
            if (filtroMax === 'todos') return true
            if (d.tipo === 'PA') return true
            const max = d.horasClaseMaximas || 0
            if (max === 0) return true
            return filtroMax === 'excede' ? d.horasClase > max : d.horasClase <= max
        })
        .sort((a, b) => {
            const va = getValorOrden(a, ordenCol)
            const vb = getValorOrden(b, ordenCol)
            if (va < vb) return ordenDir === 'asc' ? -1 : 1
            if (va > vb) return ordenDir === 'asc' ? 1 : -1
            return 0
        })

    const iconOrden = (col) => {
        if (ordenCol !== col) return ' ↕'
        return ordenDir === 'asc' ? ' ↑' : ' ↓'
    }

    if (cargando) return (
        <div style={{ padding: '1rem', color: '#636466', fontSize: '0.85rem' }}>Cargando tabla de horas...</div>
    )

    if (datos.length === 0) return (
        <div style={{ padding: '1rem', color: '#636466', fontSize: '0.85rem' }}>Sin docentes en esta coordinación.</div>
    )

    return (
        <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'auto', marginTop: '2rem' }}>

            {/* Modal confirmación ajuste */}
            {confirmar && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
                    <div style={{ backgroundColor: 'white', borderRadius: '1rem', padding: '2rem', maxWidth: '400px', width: '90%', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
                        <h3 style={{ marginTop: 0, color: '#F26649' }}>⚠ Confirmar ajuste</h3>
                        <p style={{ fontSize: '0.9rem' }}>
                            Vas a reducir las horas de <strong>{confirmar.nombre}</strong> de{' '}
                            <strong>{confirmar.valorActual}h</strong> a <strong>{confirmar.valorNuevo}h</strong>.
                        </p>
                        <p style={{ fontSize: '0.85rem', color: '#636466' }}>
                            El sistema quitará materias asignadas de este docente en los grupos hasta alcanzar el objetivo.
                            Las materias quitadas quedarán sin docente asignado.
                        </p>
                        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                            <button onClick={cancelarAjuste}
                                style={{ padding: '0.5rem 1rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                                Cancelar
                            </button>
                            <button onClick={ejecutarAjuste}
                                style={{ padding: '0.5rem 1rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                Confirmar ajuste
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>📊 Tabla de horas docentes</strong>
                <span style={{ fontSize: '0.78rem', color: '#636466' }}>
                    Estándar PTC/ADMIN/COORD: <strong>{ESTANDAR_PTC}h</strong>
                </span>
            </div>

            {/* Filtros */}
            <div style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #eee', backgroundColor: '#fafafa', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                <input placeholder="🔍 Buscar docente..." value={busqueda} onChange={e => setBusqueda(e.target.value)}
                    style={{ padding: '0.35rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #ccc', fontSize: '0.8rem', width: '180px' }} />

                <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: '#636466', marginRight: '0.2rem' }}>Tipo:</span>
                    {TIPOS.map(t => (
                        <button key={t} onClick={() => toggleTipo(t)}
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer',
                                backgroundColor: filtroTipos.has(t) ? colorTipo(t) : '#eee',
                                color: filtroTipos.has(t) ? '#221F20' : '#636466',
                                fontWeight: filtroTipos.has(t) ? 'bold' : 'normal' }}>
                            {t}
                        </button>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: '#636466' }}>SS PA:</span>
                    {[['todos','Todos'],['cumple','✔'],['nocumple','✗']].map(([val, label]) => (
                        <button key={val} onClick={() => setFiltroSS(val)}
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer',
                                backgroundColor: filtroSS === val ? '#FCB814' : '#eee',
                                fontWeight: filtroSS === val ? 'bold' : 'normal' }}>
                            {label}
                        </button>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: '#636466' }}>Mín:</span>
                    {[['todos','Todos'],['cumple','✔'],['nocumple','✗']].map(([val, label]) => (
                        <button key={val} onClick={() => setFiltroMin(val)}
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer',
                                backgroundColor: filtroMin === val ? '#3D7B93' : '#eee',
                                color: filtroMin === val ? 'white' : '#636466',
                                fontWeight: filtroMin === val ? 'bold' : 'normal' }}>
                            {label}
                        </button>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: '#636466' }}>Máx:</span>
                    {[['todos','Todos'],['excede','⚠'],['ok','✔']].map(([val, label]) => (
                        <button key={val} onClick={() => setFiltroMax(val)}
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer',
                                backgroundColor: filtroMax === val ? '#F26649' : '#eee',
                                color: filtroMax === val ? 'white' : '#636466',
                                fontWeight: filtroMax === val ? 'bold' : 'normal' }}>
                            {label}
                        </button>
                    ))}
                </div>

                <span style={{ fontSize: '0.75rem', color: '#636466', marginLeft: 'auto' }}>
                    {datosFiltrados.length} / {datos.length} docentes
                </span>
            </div>

            {/* Tabla */}
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.78rem', minWidth: '1100px' }}>
                <thead>
                    <tr style={{ backgroundColor: '#f9f9f9' }}>
                        <th onClick={() => ordenar('nombre')} style={{ padding: '0.6rem 1rem', textAlign: 'left', border: '1px solid #eee', minWidth: '180px', cursor: 'pointer', userSelect: 'none' }}>
                            Docente{iconOrden('nombre')}
                        </th>
                        <th onClick={() => ordenar('tipo')} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', border: '1px solid #eee', minWidth: '60px', cursor: 'pointer', userSelect: 'none' }}>
                            Tipo{iconOrden('tipo')}
                        </th>
                        {COLS.map(c => (
                            <th key={c.key} onClick={() => ordenar(c.key)}
                                style={{ padding: '0.6rem 0.5rem', textAlign: 'center', border: '1px solid #eee', minWidth: '75px', cursor: 'pointer', userSelect: 'none' }}>
                                {c.label}{iconOrden(c.key)}
                                {c.editable && <div style={{ fontSize: '0.65rem', color: '#F26649', fontWeight: 'normal' }}>editable</div>}
                                {c.auto && !c.editable && <div style={{ fontSize: '0.65rem', color: '#81C99C', fontWeight: 'normal' }}>auto</div>}
                                {c.soloTipos && <div style={{ fontSize: '0.65rem', color: '#8781BD', fontWeight: 'normal' }}>PTC/ADM</div>}
                            </th>
                        ))}
                        <th onClick={() => ordenar('total')} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', border: '1px solid #eee', minWidth: '80px', cursor: 'pointer', userSelect: 'none' }}>
                            Total{iconOrden('total')}
                        </th>
                        <th style={{ padding: '0.6rem 0.5rem', textAlign: 'center', border: '1px solid #eee', minWidth: '80px' }}>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {datosFiltrados.length === 0 && (
                        <tr>
                            <td colSpan={COLS.length + 4} style={{ padding: '2rem', textAlign: 'center', color: '#636466' }}>
                                Sin resultados con los filtros aplicados
                            </td>
                        </tr>
                    )}
                    {datosFiltrados.map(d => {
                        const totalCalc =
                            d.horasClase +
                            d.horasTutoria +
                            (parseInt(getValor(d, 'horasInvestigacion')) || 0) +
                            (parseInt(getValor(d, 'horasGestion'))       || 0) +
                            (parseInt(getValor(d, 'horasAsesorias'))     || 0) +
                            Math.floor((parseInt(getValor(d, 'alumnosEstadia')) || 0) / 2) +
                            (parseInt(getValor(d, 'horasPreparacion'))   || 0)

                        const estandar   = d.estandar
                        const hayEdicion = tieneEdiciones(d)
                        const enGuardado = guardando.has(d.docenteId)
                        const enAjuste   = ajustando.has(d.docenteId)
                        const esPA       = d.tipo === 'PA'
                        const minSeguro  = esPA ? minimoSeguroSocial(d.gradoAcademico) : null
                        const horasPA    = d.horasClase + d.horasTutoria
                        const minPTC     = !esPA ? (parseInt(getValor(d, 'horasClaseMinimas')) || 0) : null
                        const maxPTC     = !esPA ? (parseInt(getValor(d, 'horasClaseMaximas')) || 0) : null

                        return (
                            <tr key={d.docenteId} style={{ borderBottom: '1px solid #f0f0f0', opacity: enAjuste ? 0.6 : 1 }}>
                                {/* Nombre */}
                                <td style={{ padding: '0.5rem 1rem', border: '1px solid #eee' }}>
                                    <div style={{ fontWeight: 'bold' }}>{d.nombre}</div>
                                    <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                                        {esPA && minSeguro && (
                                            <span style={{ fontSize: '0.68rem', backgroundColor: horasPA >= minSeguro ? '#81C99C' : '#F26649', color: horasPA >= minSeguro ? '#221F20' : 'white', padding: '0.1rem 0.35rem', borderRadius: '0.3rem' }}>
                                                SS: {horasPA}/{minSeguro}h
                                            </span>
                                        )}
                                        {!esPA && minPTC > 0 && (
                                            <span style={{ fontSize: '0.68rem', backgroundColor: d.horasClase >= minPTC ? '#81C99C' : '#F26649', color: d.horasClase >= minPTC ? '#221F20' : 'white', padding: '0.1rem 0.35rem', borderRadius: '0.3rem' }}>
                                                Mín: {d.horasClase}/{minPTC}h
                                            </span>
                                        )}
                                        {!esPA && maxPTC > 0 && d.horasClase > maxPTC && (
                                            <span style={{ fontSize: '0.68rem', backgroundColor: '#F26649', color: 'white', padding: '0.1rem 0.35rem', borderRadius: '0.3rem' }}>
                                                ⚠ Excede máx {maxPTC}h
                                            </span>
                                        )}
                                    </div>
                                </td>

                                {/* Tipo */}
                                <td style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #eee', backgroundColor: colorTipo(d.tipo) + '33' }}>
                                    <span style={{ fontSize: '0.7rem', backgroundColor: colorTipo(d.tipo), padding: '0.2rem 0.5rem', borderRadius: '0.3rem', fontWeight: 'bold', color: '#221F20', fontWeight: 'bold', }}>
                                        {d.tipo}
                                    </span>
                                </td>

                                {/* Columnas */}
                                {COLS.map(c => {
                                    if (c.soloTipos && !c.soloTipos.includes(d.tipo)) {
                                        return <td key={c.key} style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #eee', backgroundColor: '#f9f9f9', color: '#ccc' }}>—</td>
                                    }

                                    const val = c.esAlumnos
                                        ? getValor(d, 'alumnosEstadia')
                                        : c.key === 'horasEstadia'
                                            ? Math.floor((parseInt(getValor(d, 'alumnosEstadia')) || 0) / 2)
                                            : getValor(d, c.key)

                                    // Horas clase y tutoría — editables con ajuste
                                    if (c.editable) {
                                        const editKey   = `${d.docenteId}_${c.key}`
                                        const enEdicion = editando[editKey] !== undefined
                                        return (
                                            <td key={c.key} style={{ padding: '0.3rem', border: '1px solid #eee', backgroundColor: enEdicion ? '#FFF0EE' : '#fafafa' }}>
                                                <input
                                                    type="number" min="0" max="200"
                                                    value={val}
                                                    onChange={e => cambiarValor(d.docenteId, c.key, e.target.value)}
                                                    onBlur={e => handleBlurAjuste(d, c.key, e.target.value)}
                                                    disabled={enAjuste}
                                                    style={{
                                                        width: '100%', padding: '0.3rem', textAlign: 'center',
                                                        border:          enEdicion ? '1px solid #F26649' : '1px solid #ddd',
                                                        borderRadius:    '0.3rem', fontSize: '0.78rem',
                                                        backgroundColor: enEdicion ? '#FFF0EE' : '#fafafa',
                                                        color:           '#221F20', fontWeight: 'bold',
                                                        cursor:          enAjuste ? 'not-allowed' : 'text'
                                                    }}
                                                />
                                            </td>
                                        )
                                    }

                                    if (c.auto) {
                                        return (
                                            <td key={c.key} style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #eee', backgroundColor: '#fafafa', color: '#8781BD', fontWeight: 'bold' }}>
                                                {val}
                                            </td>
                                        )
                                    }

                                    const campoKey  = c.esAlumnos ? 'alumnosEstadia' : c.key
                                    const editKey   = `${d.docenteId}_${campoKey}`
                                    const enEdicion = editando[editKey] !== undefined

                                    return (
                                        <td key={c.key} style={{ padding: '0.3rem', border: '1px solid #eee' }}>
                                            <input type="number" min="0" max="99" value={val}
                                                onChange={e => cambiarValor(d.docenteId, campoKey, e.target.value)}
                                                style={{
                                                    width: '100%', padding: '0.3rem', textAlign: 'center',
                                                    border:          enEdicion ? '1px solid #FCB814' : '1px solid #eee',
                                                    borderRadius:    '0.3rem', fontSize: '0.78rem',
                                                    backgroundColor: enEdicion ? '#FFF8E7' : 'white',
                                                    color:           '#221F20'
                                                }}
                                            />
                                        </td>
                                    )
                                })}

                                {/* Total */}
                                <td style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #eee', fontWeight: 'bold', fontSize: '0.85rem', color: colorTotal(totalCalc, estandar) }}>
                                    {totalCalc}
                                    {estandar && <span style={{ fontSize: '0.7rem', color: '#636466', display: 'block' }}>/ {estandar}h</span>}
                                    {esPA && minSeguro && (
                                        <span style={{ fontSize: '0.65rem', color: horasPA >= minSeguro ? '#81C99C' : '#F26649', display: 'block' }}>
                                            SS {horasPA >= minSeguro ? '✔' : '✗'}
                                        </span>
                                    )}
                                </td>

                                {/* Acciones */}
                                <td style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #eee' }}>
                                    {enAjuste ? (
                                        <span style={{ fontSize: '0.72rem', color: '#636466' }}>⏳</span>
                                    ) : hayEdicion ? (
                                        <button onClick={() => guardarDocente(d)} disabled={enGuardado}
                                            style={{ padding: '0.3rem 0.6rem', backgroundColor: enGuardado ? '#ccc' : '#FCB814', border: 'none', borderRadius: '0.4rem', cursor: enGuardado ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.75rem' }}>
                                            {enGuardado ? '...' : 'Guardar'}
                                        </button>
                                    ) : (
                                        <span style={{ fontSize: '0.72rem', color: '#81C99C' }}>✔</span>
                                    )}
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}