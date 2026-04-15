import { useState, useEffect } from 'react'
import axios from 'axios'
import TablaHoras from './TablaHoras'
import { PeriodoSelector, BannerSoloLectura } from '../../components/PeriodoSelector'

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

export default function CargaAcademica({ coordinacion, coordinaciones = [], onVolver, sinHeader = false }) {
    const allCoords  = coordinaciones.length > 0 ? coordinaciones : [coordinacion]
    const [coordSel, setCoordSel] = useState(allCoords[0])
    const soloLectura = coordSel.estado !== 'ABIERTO'
    const [grupos,           setGrupos]           = useState([])
    const [docentes,         setDocentes]         = useState([])
    const [carga,            setCarga]            = useState([])
    const [cargandoInicial,  setCargandoInicial]  = useState(true)
    const [refreshTabla,     setRefreshTabla]     = useState(0)
    const [autoAsignando,           setAutoAsignando]           = useState(false)
    const [aprobandoTodo,           setAprobandoTodo]           = useState(false)
    const [desaprobando,            setDesaprobando]            = useState(false)
    const [pantallaCompleta,        setPantallaCompleta]        = useState(null) // null | 'cuatrimestres' | 'horas'
    const [error,                   setError]                   = useState('')
    const [editando,                setEditando]                = useState(null) // { materiaId, grupoId }
    const [docentesDisponibilidad,  setDocentesDisponibilidad]  = useState({}) // { docenteId: { horasDisponibles, horasCarga, horasLibres, puedeTomar } }
    const [modalExclusion,          setModalExclusion]          = useState(null) // null | { seccionA, seccionB, excluidos: Set }

    const cargar = async () => {
        try {
            const res = await axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga`)
            setGrupos(res.data.grupos)
            setDocentes(res.data.docentes)
            setCarga(res.data.carga)
            setRefreshTabla(t => t + 1)

            // Cargar disponibilidad de docentes
            const disponibilidad = {}
            for (const rel of res.data.docentes) {
                try {
                    const dispRes = await axios.get(
                        `http://localhost:3000/api/coordinaciones/${coordSel.id}/docente/${rel.docenteId}/disponibilidad`
                    )
                    disponibilidad[rel.docenteId] = dispRes.data
                } catch (e) {
                    // Si falla para un docente, continuar con los demás
                    disponibilidad[rel.docenteId] = { horasDisponibles: 0, horasCarga: 0, horasLibres: 0, puedeTomar: false }
                }
            }
            setDocentesDisponibilidad(disponibilidad)
        } catch { setError('Error al cargar datos') }
        finally { setCargandoInicial(false) }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { cargar() }, [coordSel.id])

    const getCarga = (grupoId, materiaId) =>
        carga.find(c => c.grupoId === grupoId && c.materiaId === materiaId)

    const asignar = async (materiaId, grupoId, docenteId) => {
        setError('')
        try {
            // Validar disponibilidad
            const disp = docentesDisponibilidad[docenteId]
            const materia = grupos.flatMap(g => g.cuatrimestre?.materias || []).find(m => m.id === materiaId)

            if (disp && !disp.puedeTomar) {
                setError(`❌ ${disp.nombre} no tiene horas disponibles (${disp.horasLibres}h libres)`)
                return
            }

            if (disp && materia && disp.horasLibres < materia.horasSemanales) {
                setError(`❌ ${disp.nombre} solo tiene ${disp.horasLibres}h libres, pero esta materia requiere ${materia.horasSemanales}h`)
                return
            }

            await axios.post(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga`, {
                docenteId, materiaId, grupoId
            })
            setEditando(null)
            cargar()
        } catch (e) { setError(e.response?.data?.error || 'Error al asignar') }
    }

    const quitar = async (cargaId) => {
        try {
            await axios.delete(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga/${cargaId}`)
            cargar()
        } catch { setError('Error al quitar asignación') }
    }

    const aprobar = async (cargaId) => {
        // Optimistic update inmediato — el badge cambia antes de la respuesta
        setCarga(prev => prev.map(c => c.id === cargaId ? { ...c, estado: 'APROBADO' } : c))
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga/${cargaId}`, {
                estado: 'APROBADO'
            })
            await cargar()
        } catch {
            setError('Error al aprobar asignación')
            await cargar() // revertir si falla
        }
    }

    const desaprobar = async (cargaId) => {
        // Optimistic update inmediato
        setCarga(prev => prev.map(c => c.id === cargaId ? { ...c, estado: 'PROPUESTO' } : c))
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga/${cargaId}`, {
                estado: 'PROPUESTO'
            })
            await cargar()
        } catch {
            setError('Error al desaprobar asignación')
            await cargar() // revertir si falla
        }
    }

    const aprobarTodo = async () => {
        if (!window.confirm('¿Aprobar TODAS las asignaciones actuales?')) return
        setAprobandoTodo(true)
        // Optimistic update
        setCarga(prev => prev.map(c => ({ ...c, estado: 'APROBADO' })))
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga/aprobar-todo`)
            await cargar()
        } catch {
            setError('Error al aprobar todo')
            await cargar() // revertir
        }
        finally { setAprobandoTodo(false) }
    }

    const desaprobarTodo = async () => {
        if (!window.confirm('¿Devolver TODAS las asignaciones a PROPUESTO? El algoritmo podrá reasignarlas.')) return
        setDesaprobando(true)
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/carga/desaprobar-todo`)
            await cargar()
        } catch { setError('Error al desaprobar todo') }
        finally { setDesaprobando(false) }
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

    const abrirModalPreAsignacion = () => {
    const MARGEN_GRIS = 5 // horas de margen para considerar "zona de riesgo"

    const seccionA = [] // no pueden llegar al mínimo
    const seccionB = [] // pueden pero con margen ajustado

    docentes.forEach(rel => {
        if (rel.docente.tipo !== 'PA') return // solo PA tienen mínimo del seguro

        const grado    = rel.docente.gradoAcademico
        const minimo   = minimoSeguroSocial(grado)
        const disp     = docentesDisponibilidad[rel.docenteId]
        const horasDisp = disp?.horasDisponibles || 0
        const horasYa  = (disp?.horasCarga || 0)
        const margen   = horasDisp - minimo

        if (horasDisp < minimo) {
            seccionA.push({ rel, grado, minimo, horasDisp, horasYa, deficit: minimo - horasDisp })
        } else if (margen < MARGEN_GRIS) {
            seccionB.push({ rel, grado, minimo, horasDisp, horasYa, margen })
        }
    })

    // Si no hay nadie en riesgo, correr directamente sin modal
    if (seccionA.length === 0 && seccionB.length === 0) {
        autoAsignar(new Set())
        return
    }

    // Pre-marcar sección A como excluidos por defecto
    const excluidosIniciales = new Set(seccionA.map(d => d.rel.docenteId))
    setModalExclusion({ seccionA, seccionB, excluidos: excluidosIniciales })
}

const autoAsignar = async (docentesExcluidos = new Set()) => {
    setModalExclusion(null)
    setAutoAsignando(true)
    setError('')
    try {
        // ── Antes de borrar: detectar docentes con carga completamente aprobada ──
        // Un docente "aprobado" tiene al menos una asignación y TODAS son APROBADO/MODIFICADO.
        // El algoritmo no les asignará nada nuevo.
        const cargaPorDocente = {}
        carga.forEach(c => {
            if (!cargaPorDocente[c.docenteId]) cargaPorDocente[c.docenteId] = []
            cargaPorDocente[c.docenteId].push(c)
        })
        const docentesAprobados = new Set(
            Object.entries(cargaPorDocente)
                .filter(([, cargas]) =>
                    cargas.length > 0 &&
                    cargas.every(c => c.estado === 'APROBADO' || c.estado === 'MODIFICADO')
                )
                .map(([id]) => parseInt(id))
        )

        // ── Paso 0: limpiar PROPUESTO y recargar carga fresca ─────────
        await axios.delete(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga/propuestos`)
        const resCargaFresh = await axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga`)
        const cargaFresh    = resCargaFresh.data.carga
        const getCargaFresh = (grupoId, materiaId) =>
            cargaFresh.find(c => c.grupoId === grupoId && c.materiaId === materiaId)

        const resHoras  = await axios.get(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga-horas`)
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

        // Bug fix: excedioMax ahora cuenta clase + tutoría contra el máximo
        const excedioMax = (id, horas) => {
            const max = getMax(id)
            return max > 0 && (getHorasClase(id) + getHorasTutoria(id) + horas) > max
        }

        // Bug fix: verificar disponibilidad real del docente antes de asignar
        // horasDisponibles viene de docentesDisponibilidad (cargado en cargar())
        // horasLibres se recalcula dinámicamente conforme se asignan materias
        const getHorasLibres = (id) => {
            const totalDisp = docentesDisponibilidad[id]?.horasDisponibles || 0
            return totalDisp - getHorasClase(id) - getHorasTutoria(id)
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
                // Saltar solo las que ya están APROBADAS (o MODIFICADAS)
                if (!getCargaFresh(grupo.id, materia.id)) {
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
                .filter(rel => !docentesAprobados.has(rel.docenteId))
                .filter(rel => !docentesExcluidos.has(rel.docenteId))
                .filter(rel => !excedioMax(rel.docenteId, materia.horasSemanales))
                .filter(rel => getHorasLibres(rel.docenteId) >= materia.horasSemanales)

            if (candidatos.length === 0) continue

            candidatos.sort((a, b) => {
                const tipoA = prioridadTipo[getTipo(a.docenteId)] || 99
                const tipoB = prioridadTipo[getTipo(b.docenteId)] || 99
                if (tipoA !== tipoB) return tipoA - tipoB

                // Cualquier docente que no ha cumplido su mínimo configurado va primero
                const minA = getMin(a.docenteId)
                const minB = getMin(b.docenteId)
                if (minA > 0 || minB > 0) {
                    const aCumpleMin = minA === 0 || getHorasClase(a.docenteId) >= minA
                    const bCumpleMin = minB === 0 || getHorasClase(b.docenteId) >= minB
                    if (!aCumpleMin && bCumpleMin) return -1
                    if (aCumpleMin && !bCumpleMin) return 1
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
            await axios.post(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga`, {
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
                .filter(rel => !docentesAprobados.has(rel.docenteId))
                .filter(rel => !docentesExcluidos.has(rel.docenteId))
                .filter(rel => !excedioMax(rel.docenteId, materia.horasSemanales))
                .filter(rel => getHorasLibres(rel.docenteId) >= materia.horasSemanales)

            todosDocentes.sort((a, b) => {
                const tipoA = prioridadTipo[getTipo(a.docenteId)] || 99
                const tipoB = prioridadTipo[getTipo(b.docenteId)] || 99
                if (tipoA !== tipoB) return tipoA - tipoB
                return getHorasTutoria(a.docenteId) - getHorasTutoria(b.docenteId)
            })

            // PTC / ADMINISTRATIVO / COORDINADOR: máximo 1 grupo tutorado (2h)
            const tiposLimitados = ['PTC', 'ADMINISTRATIVO', 'COORDINADOR']
            const candidatos = todosDocentes.filter(d => {
                const tipo = getTipo(d.docenteId)
                if (tiposLimitados.includes(tipo)) return getHorasTutoria(d.docenteId) === 0
                return true // PA: sin límite estricto en autoasignación
            })
            const candidato = candidatos.length > 0 ? candidatos[0] : null
            if (!candidato) continue

            await axios.post(`http://localhost:3000/api/coordinaciones/${coordSel.id}/carga`, {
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

    if (cargandoInicial) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: sinHeader ? '6rem' : '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    return (
        <div style={{ fontFamily: 'monospace', ...(sinHeader ? {} : { minHeight: '100vh', backgroundColor: '#f5f5f5' }) }}>

        {/* ── Modal de exclusión pre-asignación ─────────────────────── */}
        {modalExclusion && (
            <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                <div style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 8px 32px rgba(0,0,0,0.25)', width: '100%', maxWidth: '640px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', fontFamily: 'monospace' }}>

                    {/* Header */}
                    <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #eee' }}>
                        <h3 style={{ margin: 0, fontSize: '1rem' }}>👥 Revisión de docentes antes de asignar</h3>
                        <p style={{ margin: '0.4rem 0 0', fontSize: '0.8rem', color: '#636466' }}>
                            Se detectaron docentes que podrían no alcanzar el mínimo del seguro social.
                            Marca los que deseas <strong>excluir</strong> de la asignación automática.
                        </p>
                    </div>

                    {/* Cuerpo scrollable */}
                    <div style={{ overflowY: 'auto', padding: '1.25rem 1.5rem', flex: 1 }}>

                        {/* Sección A */}
                        {modalExclusion.seccionA.length > 0 && (
                            <div style={{ marginBottom: '1.5rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 'bold', backgroundColor: '#F26649', color: 'white', padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>
                                        SECCIÓN A — IMPOSIBLE ALCANZAR MÍNIMO
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: '#636466', margin: '0 0 0.75rem' }}>
                                    Estos docentes tienen menos horas disponibles en su horario que el mínimo requerido por su grado académico.
                                </p>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: '#f9f9f9' }}>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'left', border: '1px solid #eee' }}>Docente</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Grado</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Disponible</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Mínimo</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Déficit</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Excluir</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {modalExclusion.seccionA.map(({ rel, grado, minimo, horasDisp, deficit }) => {
                                            const excluido = modalExclusion.excluidos.has(rel.docenteId)
                                            return (
                                                <tr key={rel.docenteId} style={{ backgroundColor: excluido ? '#fff5f5' : 'white' }}>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee' }}>{rel.docente.nombre}</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center', fontSize: '0.7rem' }}>{grado}</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center' }}>{horasDisp}h</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center' }}>{minimo}h</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center', color: '#F26649', fontWeight: 'bold' }}>−{deficit}h</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center' }}>
                                                        <input type="checkbox" checked={excluido}
                                                            onChange={() => setModalExclusion(m => {
                                                                const s = new Set(m.excluidos)
                                                                excluido ? s.delete(rel.docenteId) : s.add(rel.docenteId)
                                                                return { ...m, excluidos: s }
                                                            })} />
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Sección B */}
                        {modalExclusion.seccionB.length > 0 && (
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 'bold', backgroundColor: '#FCB814', color: '#221F20', padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>
                                        SECCIÓN B — MARGEN AJUSTADO
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: '#636466', margin: '0 0 0.75rem' }}>
                                    Estos docentes tienen disponibilidad suficiente pero con poco margen. Podrían no alcanzar el mínimo dependiendo de las asignaciones.
                                </p>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: '#f9f9f9' }}>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'left', border: '1px solid #eee' }}>Docente</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Grado</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Disponible</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Mínimo</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Margen</th>
                                            <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', border: '1px solid #eee' }}>Excluir</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {modalExclusion.seccionB.map(({ rel, grado, minimo, horasDisp, margen }) => {
                                            const excluido = modalExclusion.excluidos.has(rel.docenteId)
                                            return (
                                                <tr key={rel.docenteId} style={{ backgroundColor: excluido ? '#fff5f5' : 'white' }}>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee' }}>{rel.docente.nombre}</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center', fontSize: '0.7rem' }}>{grado}</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center' }}>{horasDisp}h</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center' }}>{minimo}h</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center', color: '#FCB814', fontWeight: 'bold' }}>+{margen}h</td>
                                                    <td style={{ padding: '0.4rem 0.6rem', border: '1px solid #eee', textAlign: 'center' }}>
                                                        <input type="checkbox" checked={excluido}
                                                            onChange={() => setModalExclusion(m => {
                                                                const s = new Set(m.excluidos)
                                                                excluido ? s.delete(rel.docenteId) : s.add(rel.docenteId)
                                                                return { ...m, excluidos: s }
                                                            })} />
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontSize: '0.78rem', color: '#636466' }}>
                            {modalExclusion.excluidos.size > 0
                                ? `${modalExclusion.excluidos.size} docente(s) excluido(s) de la asignación`
                                : 'Ningún docente excluido — se incluirán todos'}
                        </span>
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <button onClick={() => setModalExclusion(null)}
                                style={{ padding: '0.5rem 1rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                                Cancelar
                            </button>
                            <button onClick={() => autoAsignar(modalExclusion.excluidos)}
                                style={{ padding: '0.5rem 1.25rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                                ✔ Proceder con asignación
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}

            {!sinHeader && (
            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>📋 Carga académica</h2>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    {!soloLectura && (<>
                    <button onClick={aprobarTodo} disabled={aprobandoTodo}
                        title="Aprueba todas las asignaciones actuales de una vez"
                        style={{ padding: '0.5rem 1rem', backgroundColor: aprobandoTodo ? '#ccc' : '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: aprobandoTodo ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                        {aprobandoTodo ? '⏳...' : '✔ Aprobar todo'}
                    </button>
                    <button onClick={desaprobarTodo} disabled={desaprobando}
                        title="Devuelve todas las asignaciones a PROPUESTO para que puedan ser reasignadas por el algoritmo"
                        style={{ padding: '0.5rem 1rem', backgroundColor: desaprobando ? '#ccc' : '#8781BD', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: desaprobando ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                        {desaprobando ? '⏳...' : '↩ Desaprobar todo'}
                    </button>
                    <button onClick={abrirModalPreAsignacion} disabled={autoAsignando}
                        title="Limpia las asignaciones PROPUESTO y reasigna automáticamente. Las asignaciones APROBADO no se tocan."
                        style={{ padding: '0.5rem 1rem', backgroundColor: autoAsignando ? '#ccc' : '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: autoAsignando ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                        {autoAsignando ? '⏳ Reasignando...' : '⚡ Autoasignar / Rebalancear'}
                    </button>
                    </>)}
                    <button onClick={onVolver} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>
                        ← Volver
                    </button>
                </div>
            </div>
            )}

            {!sinHeader && <PeriodoSelector coordinaciones={allCoords} coordSel={coordSel} onChange={setCoordSel} />}
            {!sinHeader && soloLectura && <BannerSoloLectura />}

            <div style={{ padding: '1rem 1.5rem', display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>

                {/* ── Columna izquierda: tablas por cuatrimestre ── */}
                {pantallaCompleta !== 'horas' && (
                <div style={{ flex: pantallaCompleta === 'cuatrimestres' ? '1 1 100%' : '1 1 40%', minWidth: 0 }}>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                    <button
                        onClick={() => setPantallaCompleta(p => p === 'cuatrimestres' ? null : 'cuatrimestres')}
                        title={pantallaCompleta === 'cuatrimestres' ? 'Restaurar vista' : 'Pantalla completa'}
                        style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}>
                        {pantallaCompleta === 'cuatrimestres' ? '⊠ Restaurar' : '⛶ Pantalla completa'}
                    </button>
                </div>

                {error && <p style={{ color: 'red', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

                {cuatrimestres.map(({ cuatrimestre, grupos: gruposCuat }) => {
                    const materias = cuatrimestre?.materias || []
                    const turno    = gruposCuat[0]?.turno || ''

                    return (
                        <div key={cuatrimestre.id} style={{ backgroundColor: 'white', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1.5rem', overflow: 'hidden' }}>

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
                                            <th style={{ padding: '0.6rem 0.5rem', textAlign: 'left', border: '1px solid #eee', minWidth: '130px' }}>Materia</th>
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
                                                <td style={{ padding: '0.5rem 0.5rem', border: '1px solid #eee', fontSize: '0.75rem' }}>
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
                                                            {estaEditando && !soloLectura ? (
                                                                <div>
                                                                    <select autoFocus defaultValue=""
                                                                        onChange={e => { if (e.target.value) asignar(m.id, g.id, e.target.value) }}
                                                                        onBlur={() => setEditando(null)}
                                                                        style={{ width: '100%', padding: '0.3rem', borderRadius: '0.4rem', border: '1px solid #FCB814', fontSize: '0.75rem' }}>
                                                                        <option value="">Seleccionar...</option>
                                                                        {recomendados.length > 0 && (
                                                                            <optgroup label="⭐ Recomendados">
                                                                                {recomendados.map(rel => {
                                                                                    const disp = docentesDisponibilidad[rel.docenteId]
                                                                                    const label = `${rel.docente.nombre.split(' ')[0]} ${rel.docente.nombre.split(' ')[1] || ''} (${disp?.horasLibres || 0}h libres)`
                                                                                    return (
                                                                                        <option key={rel.docenteId} value={rel.docenteId} disabled={!disp?.puedeTomar}>
                                                                                            {label}
                                                                                        </option>
                                                                                    )
                                                                                })}
                                                                            </optgroup>
                                                                        )}
                                                                        {otros.length > 0 && (
                                                                            <optgroup label="Otros">
                                                                                {otros.map(rel => {
                                                                                    const disp = docentesDisponibilidad[rel.docenteId]
                                                                                    const label = `${rel.docente.nombre.split(' ')[0]} ${rel.docente.nombre.split(' ')[1] || ''} (${disp?.horasLibres || 0}h libres)`
                                                                                    return (
                                                                                        <option key={rel.docenteId} value={rel.docenteId} disabled={!disp?.puedeTomar}>
                                                                                            {label}
                                                                                        </option>
                                                                                    )
                                                                                })}
                                                                            </optgroup>
                                                                        )}
                                                                    </select>
                                                                </div>
                                                            ) : asig ? (
                                                                <div>
                                                                    <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#221F20', marginBottom: '0.2rem' }}>
                                                                        {asig.docente.nombre}
                                                                    </div>
                                                                    <div style={{ display: 'flex', gap: '0.3rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                                                                        <span style={{ fontSize: '0.65rem', backgroundColor: colorEstado(asig.estado), padding: '0.1rem 0.3rem', borderRadius: '0.3rem' }}>
                                                                            {asig.estado}
                                                                        </span>
                                                                        {!soloLectura && asig.estado === 'PROPUESTO' && (
                                                                            <button onClick={() => aprobar(asig.id)}
                                                                                title="Aprobar asignación"
                                                                                style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>
                                                                                ✔
                                                                            </button>
                                                                        )}
                                                                        {!soloLectura && (asig.estado === 'APROBADO' || asig.estado === 'MODIFICADO') && (
                                                                            <button onClick={() => desaprobar(asig.id)}
                                                                                title="Devolver a PROPUESTO para que el algoritmo pueda reasignarla"
                                                                                style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', backgroundColor: '#8781BD', color: 'white', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>
                                                                                ↩
                                                                            </button>
                                                                        )}
                                                                        {!soloLectura && (
                                                                        <button onClick={() => setEditando({ materiaId: m.id, grupoId: g.id })}
                                                                            style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>
                                                                            ✎
                                                                        </button>
                                                                        )}
                                                                        {!soloLectura && (
                                                                        <button onClick={() => quitar(asig.id)}
                                                                            style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>
                                                                            ×
                                                                        </button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ) : !soloLectura ? (
                                                                <button onClick={() => setEditando({ materiaId: m.id, grupoId: g.id })}
                                                                    style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', backgroundColor: '#eee', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', color: '#636466' }}>
                                                                    + Asignar
                                                                </button>
                                                            ) : (
                                                                <span style={{ fontSize: '0.75rem', color: '#ccc' }}>—</span>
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

                </div>
                )}{/* fin columna izquierda */}

                {/* ── Columna derecha: tabla de horas docentes ── */}
                {pantallaCompleta !== 'cuatrimestres' && (
                <div style={sinHeader ? {
                    flex: '1 1 60%', minWidth: 0
                } : {
                    flex: pantallaCompleta === 'horas' ? '1 1 100%' : '1 1 60%', minWidth: 0,
                    position: 'sticky', top: 0,
                    alignSelf: 'flex-start',
                    height: 'calc(100vh - 64px)',
                    overflow: 'hidden',
                    display: 'flex', flexDirection: 'column',
                    borderRadius: '1rem',
                }}>
                    {!sinHeader && (
                    <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'flex-end', padding: '0 0 0.5rem 0' }}>
                        <button
                            onClick={() => setPantallaCompleta(p => p === 'horas' ? null : 'horas')}
                            title={pantallaCompleta === 'horas' ? 'Restaurar vista' : 'Pantalla completa'}
                            style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}>
                            {pantallaCompleta === 'horas' ? '⊠ Restaurar' : '⛶ Pantalla completa'}
                        </button>
                    </div>
                    )}
                    <div style={sinHeader ? {} : { flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                        <TablaHoras coordinacion={coordSel} onCargaActualizada={cargar} refreshTrigger={refreshTabla} />
                    </div>
                </div>
                )}

            </div>
        </div>
    )
}