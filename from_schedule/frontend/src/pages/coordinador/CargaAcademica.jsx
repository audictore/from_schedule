import { useState, useEffect } from 'react'
import axios from 'axios'
import TablaHoras from './TablaHoras'

const colorEstado = (estado) => ({
    PROPUESTO:  '#FCB814',
    APROBADO:   '#81C99C',
    MODIFICADO: '#3D7B93'
}[estado] || '#ccc')

const minimoSeguroSocial = (grado) => ({
    DOCTORADO:    19,
    MAESTRIA:     21,
    LICENCIATURA: 23
}[grado] || 23)

export default function CargaAcademica({ coordinacion, onVolver }) {
    const [grupos,        setGrupos]        = useState([])
    const [docentes,      setDocentes]      = useState([])
    const [carga,         setCarga]         = useState([])
    const [cargando,      setCargando]      = useState(true)
    const [autoAsignando, setAutoAsignando] = useState(false)
    const [error,         setError]         = useState('')
    const [editando,      setEditando]      = useState(null) // { materiaId, grupoId }

    const cargar = async () => {
        setCargando(true)
        try {
            const res = await axios.get(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga`)
            setGrupos(res.data.grupos)
            setDocentes(res.data.docentes)
            setCarga(res.data.carga)
        } catch { setError('Error al cargar datos') }
        finally { setCargando(false) }
    }

    useEffect(() => { cargar() }, [])

    const getCarga = (grupoId, materiaId) =>
        carga.find(c => c.grupoId === grupoId && c.materiaId === materiaId)

    const asignar = async (materiaId, grupoId, docenteId) => {
        setError('')
        try {
            await axios.post(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga`, {
                docenteId, materiaId, grupoId
            })
            setEditando(null)
            cargar()
        } catch { setError('Error al asignar') }
    }

    const quitar = async (cargaId) => {
        try {
            await axios.delete(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga/${cargaId}`)
            cargar()
        } catch { setError('Error al quitar asignación') }
    }

    const docentesOrdenados = (materiaId) => {
        const conPerfil = new Set(
            docentes
                .filter(rel => rel.docente.docenteMaterias.some(dm => dm.materiaId === materiaId))
                .map(rel => rel.docenteId)
        )
        const recomendados = docentes.filter(rel => conPerfil.has(rel.docenteId))
        const otros        = docentes.filter(rel => !conPerfil.has(rel.docenteId))
        return { recomendados, otros }
    }

    const minimoSeguroSocial = (grado) => ({
    DOCTORADO:    19,
    MAESTRIA:     21,
    LICENCIATURA: 23
}[grado] || 23)

const autoAsignar = async () => {
    setAutoAsignando(true)
    setError('')
    try {
        const resHoras  = await axios.get(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga-horas`)
        const horasData = resHoras.data

        const horasActuales = {}
        horasData.forEach(d => {
            horasActuales[d.docenteId] = {
                horasClase:        d.horasClase,
                horasTutoria:      d.horasTutoria,
                tipo:              d.tipo,
                gradoAcademico:    d.gradoAcademico,
                horasClaseMinimas: d.horasClaseMinimas || 0,
                horasClaseMaximas: d.horasClaseMaximas || 0,
            }
        })

        const getHorasClase    = (id) => horasActuales[id]?.horasClase   || 0
        const getHorasTutoria  = (id) => horasActuales[id]?.horasTutoria || 0
        const getTipo          = (id) => horasActuales[id]?.tipo
        const getGrado         = (id) => horasActuales[id]?.gradoAcademico
        const getMin           = (id) => horasActuales[id]?.horasClaseMinimas || 0
        const getMax           = (id) => horasActuales[id]?.horasClaseMaximas || 0

        const excedioMax = (id, horas) => {
            const max = getMax(id)
            return max > 0 && (getHorasClase(id) + horas) > max
        }

        const cumpleMinPA = (id) => {
            const min   = minimoSeguroSocial(getGrado(id))
            const total = getHorasClase(id) + getHorasTutoria(id)
            return total >= min
        }

        const prioridadTipo = { PTC: 1, COORDINADOR: 2, ADMINISTRATIVO: 3, PA: 4 }

        const todasLasMaterias = []
        grupos.forEach(grupo => {
            const materias = grupo.cuatrimestre?.materias || []
            materias.forEach(materia => {
                if (!getCarga(grupo.id, materia.id)) {
                    todasLasMaterias.push({ materia, grupo })
                }
            })
        })

        const materiasNormales = todasLasMaterias.filter(({ materia }) => !materia.esTutoria)
        const tutorias         = todasLasMaterias.filter(({ materia }) => materia.esTutoria)

        // ── PASO 1: Materias normales ─────────────────────────────────
        for (const { materia, grupo } of materiasNormales) {
            const { recomendados, otros } = docentesOrdenados(materia.id)
            const candidatos = [...recomendados, ...otros]
                .filter(rel => !excedioMax(rel.docenteId, materia.horasSemanales))

            if (candidatos.length === 0) continue

            candidatos.sort((a, b) => {
                const tipoA = prioridadTipo[getTipo(a.docenteId)] || 99
                const tipoB = prioridadTipo[getTipo(b.docenteId)] || 99
                if (tipoA !== tipoB) return tipoA - tipoB

                // PTCs que no han cumplido su mínimo van primero
                if (getTipo(a.docenteId) === 'PTC' && getTipo(b.docenteId) === 'PTC') {
                    const aMin = getHorasClase(a.docenteId) >= getMin(a.docenteId)
                    const bMin = getHorasClase(b.docenteId) >= getMin(b.docenteId)
                    if (!aMin && bMin) return -1
                    if (aMin && !bMin) return 1
                }

                // PAs que no han cumplido mínimo seguro van primero
                if (getTipo(a.docenteId) === 'PA' && getTipo(b.docenteId) === 'PA') {
                    const aCumple = cumpleMinPA(a.docenteId)
                    const bCumple = cumpleMinPA(b.docenteId)
                    if (!aCumple && bCumple) return -1
                    if (aCumple && !bCumple) return 1
                }

                return getHorasClase(a.docenteId) - getHorasClase(b.docenteId)
            })

            const elegido = candidatos[0]
            await axios.post(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga`, {
                docenteId: elegido.docenteId,
                materiaId: materia.id,
                grupoId:   grupo.id
            })

            if (horasActuales[elegido.docenteId]) {
                horasActuales[elegido.docenteId].horasClase += materia.horasSemanales
            }
        }

        // ── PASO 2: Tutorías ──────────────────────────────────────────
        for (const { materia, grupo } of tutorias) {
            const todosDocentes = [...docentes]
                .filter(rel => !excedioMax(rel.docenteId, materia.horasSemanales))

            todosDocentes.sort((a, b) => {
                const tipoA = prioridadTipo[getTipo(a.docenteId)] || 99
                const tipoB = prioridadTipo[getTipo(b.docenteId)] || 99
                if (tipoA !== tipoB) return tipoA - tipoB
                return getHorasTutoria(a.docenteId) - getHorasTutoria(b.docenteId)
            })

            const conMenosTutorias = todosDocentes.filter(d => getHorasTutoria(d.docenteId) < 2)
            const candidato        = conMenosTutorias.length > 0 ? conMenosTutorias[0] : todosDocentes[0]
            if (!candidato) continue

            await axios.post(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga`, {
                docenteId: candidato.docenteId,
                materiaId: materia.id,
                grupoId:   grupo.id
            })

            if (horasActuales[candidato.docenteId]) {
                horasActuales[candidato.docenteId].horasTutoria += materia.horasSemanales
            }
        }

        await cargar()
    } catch (e) {
        console.error(e)
        setError('Error en autoasignación')
    } finally {
        setAutoAsignando(false)
    }
}

    // Agrupar grupos por cuatrimestre
    const cuatrimestresMap = new Map()
    grupos.forEach(g => {
        const cid = g.cuatrimestreId
        if (!cuatrimestresMap.has(cid)) {
            cuatrimestresMap.set(cid, {
                cuatrimestre: g.cuatrimestre,
                grupos: []
            })
        }
        cuatrimestresMap.get(cid).grupos.push(g)
    })
    const cuatrimestres = [...cuatrimestresMap.values()]

    // Total horas asignadas por grupo
    const totalHorasGrupo = (grupoId, materias) =>
        materias.reduce((s, m) => s + (getCarga(grupoId, m.id) ? m.horasSemanales : 0), 0)

    const totalHorasCuatrimestre = (materias) =>
        materias.reduce((s, m) => s + m.horasSemanales, 0)

    if (cargando) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📋 Carga académica</h2>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button onClick={autoAsignar} disabled={autoAsignando}
                        style={{ padding: '0.5rem 1rem', backgroundColor: autoAsignando ? '#ccc' : '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: autoAsignando ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                        {autoAsignando ? '⏳ Asignando...' : '⚡ Autoasignar todo'}
                    </button>
                    <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                        ← Volver
                    </button>
                </div>
            </div>

            <div style={{ padding: '2rem' }}>
                {error && <p style={{ color: 'red', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

                {cuatrimestres.map(({ cuatrimestre, grupos: gruposCuat }) => {
                    const materias = cuatrimestre?.materias || []
                    const turno    = gruposCuat[0]?.turno || ''

                    return (
                        <div key={cuatrimestre.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '2rem', overflow: 'hidden' }}>

                            {/* Header cuatrimestre */}
                            <div style={{ backgroundColor: '#221F20', color: 'white', padding: '0.75rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <strong>{cuatrimestre.numero}° cuatrimestre</strong>
                                    {cuatrimestre.tsu && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', backgroundColor: '#FCB814', color: '#221F20', padding: '0.15rem 0.5rem', borderRadius: '0.3rem' }}>{cuatrimestre.tsu}</span>}
                                </div>
                                <span style={{ fontSize: '0.8rem', color: '#ccc' }}>{turno}</span>
                            </div>

                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.8rem' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: '#f9f9f9' }}>
                                            <th style={{ padding: '0.6rem 1rem', textAlign: 'left', border: '1px solid #eee', minWidth: '220px' }}>Materia</th>
                                            <th style={{ padding: '0.6rem 0.5rem', textAlign: 'center', border: '1px solid #eee', width: '50px' }}>Horas</th>
                                            {gruposCuat.map(g => (
                                                <th key={g.id} style={{ padding: '0.6rem 1rem', textAlign: 'center', border: '1px solid #eee', minWidth: '140px' }}>
                                                    {g.nombre}
                                                    <div style={{ fontSize: '0.7rem', color: '#636466', fontWeight: 'normal' }}>{g.cantidadAlumnos} alumnos</div>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {materias.map(m => (
                                            <tr key={m.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                                {/* Materia */}
                                                <td style={{ padding: '0.5rem 1rem', border: '1px solid #eee' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                        <span>{m.nombre}</span>
                                                        {m.esTutoria && <span style={{ fontSize: '0.68rem', backgroundColor: '#81C99C', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>Tutoría</span>}
                                                        {m.esIngles && <span style={{ fontSize: '0.68rem', backgroundColor: '#3D7B93', color: 'white', padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>Inglés</span>}
                                                    </div>
                                                </td>
                                                {/* Horas */}
                                                <td style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #eee', color: '#636466', fontWeight: 'bold' }}>
                                                    {m.horasSemanales}
                                                </td>
                                                {/* Celda por grupo */}
                                                {gruposCuat.map(g => {
                                                    const asig                    = getCarga(g.id, m.id)
                                                    const estaEditando            = editando?.materiaId === m.id && editando?.grupoId === g.id
                                                    const { recomendados, otros } = docentesOrdenados(m.id)

                                                    return (
                                                        <td key={g.id} style={{ padding: '0.4rem', border: '1px solid #eee', textAlign: 'center', backgroundColor: asig ? '#f9fff9' : estaEditando ? '#FFF8E7' : 'white' }}>
                                                            {estaEditando ? (
                                                                <div>
                                                                    <select autoFocus defaultValue=""
                                                                        onChange={e => { if (e.target.value) asignar(m.id, g.id, e.target.value) }}
                                                                        onBlur={() => setEditando(null)}
                                                                        style={{ width: '100%', padding: '0.3rem', borderRadius: '0.4rem', border: '1px solid #FCB814', fontSize: '0.75rem' }}>
                                                                        <option value="">Seleccionar...</option>
                                                                        {recomendados.length > 0 && (
                                                                            <optgroup label="⭐ Recomendados">
                                                                                {recomendados.map(rel => (
                                                                                    <option key={rel.docenteId} value={rel.docenteId}>
                                                                                        {rel.docente.nombre.split(' ')[0]} {rel.docente.nombre.split(' ')[1] || ''}
                                                                                    </option>
                                                                                ))}
                                                                            </optgroup>
                                                                        )}
                                                                        {otros.length > 0 && (
                                                                            <optgroup label="Otros">
                                                                                {otros.map(rel => (
                                                                                    <option key={rel.docenteId} value={rel.docenteId}>
                                                                                        {rel.docente.nombre.split(' ')[0]} {rel.docente.nombre.split(' ')[1] || ''}
                                                                                    </option>
                                                                                ))}
                                                                            </optgroup>
                                                                        )}
                                                                    </select>
                                                                </div>
                                                            ) : asig ? (
                                                                <div>
                                                                    <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#221F20', marginBottom: '0.2rem' }}>
                                                                        {asig.docente.nombre.split(' ').slice(0,2).join(' ')}
                                                                    </div>
                                                                    <div style={{ display: 'flex', gap: '0.3rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                                                                        <span style={{ fontSize: '0.65rem', backgroundColor: colorEstado(asig.estado), padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>
                                                                            {asig.estado}
                                                                        </span>
                                                                        <button onClick={() => setEditando({ materiaId: m.id, grupoId: g.id })}
                                                                            style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>
                                                                            ✎
                                                                        </button>
                                                                        <button onClick={() => quitar(asig.id)}
                                                                            style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>
                                                                            ×
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <button onClick={() => setEditando({ materiaId: m.id, grupoId: g.id })}
                                                                    style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', color: '#636466' }}>
                                                                    + Asignar
                                                                </button>
                                                            )}
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}

                                        {/* Fila de totales */}
                                        <tr style={{ backgroundColor: '#f9f9f9', fontWeight: 'bold' }}>
                                            <td style={{ padding: '0.6rem 1rem', border: '1px solid #eee', color: '#636466' }}>Total horas</td>
                                            <td style={{ padding: '0.6rem', textAlign: 'center', border: '1px solid #eee' }}>
                                                {totalHorasCuatrimestre(materias)}
                                            </td>
                                            {gruposCuat.map(g => {
                                                const asig  = materias.filter(m => getCarga(g.id, m.id)).length
                                                const total = totalHorasGrupo(g.id, materias)
                                                const max   = totalHorasCuatrimestre(materias)
                                                return (
                                                    <td key={g.id} style={{ padding: '0.6rem', textAlign: 'center', border: '1px solid #eee', color: asig === materias.length ? '#81C99C' : '#F26649' }}>
                                                        {total}h
                                                        <div style={{ fontSize: '0.7rem', fontWeight: 'normal', color: '#636466' }}>{asig}/{materias.length} mat.</div>
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                })}

                {/* Tabla de horas */}
                <TablaHoras coordinacion={coordinacion} />
            </div>
        </div>
    )
}