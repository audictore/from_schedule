import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import axios from 'axios'
import MisDocentes            from './MisDocentes'
import Grupos                 from './Grupos'
import Disponibilidades       from './Disponibilidades'
import Aulas                  from './Aulas'
import CargaAcademica         from './CargaAcademica'
import MateriasEspecialidades from './MateriasEspecialidades'
import PerfilDocente           from './PerfilDocente'
import Horario                 from './Horario'

const colorEstado = (estado) => ({
    ABIERTO:               '#FCB814',
    CERRADO:               '#81C99C',
    REAPERTURA_SOLICITADA: '#F26649'
}[estado] || '#ccc')

export default function DashboardCoordinador() {
    const { usuario, logout } = useAuth()
    const [coordinacion,        setCoordinacion]        = useState(null)
    const [coordinaciones,      setCoordinaciones]      = useState([])
    const [cargando,            setCargando]            = useState(true)
    const [vista,               setVista]               = useState('dashboard')
    const [docenteSeleccionado, setDocenteSeleccionado] = useState(null)

    const cargar = async () => {
        try {
            const res = await axios.get(`http://localhost:3000/api/coordinaciones/mis-coordinaciones/${usuario.id}`)
            setCoordinaciones(res.data)
            setCoordinacion(prev => {
                // Keep the currently selected coordinacion if it still exists; otherwise use the first
                if (prev) {
                    const still = res.data.find(c => c.id === prev.id)
                    if (still) return still
                }
                return res.data[0] || null
            })
        } catch {
            setCoordinacion(null)
            setCoordinaciones([])
        } finally {
            setCargando(false)
        }
    }

    const cambiarEstado = async (estado) => {
        try {
            await axios.patch(`http://localhost:3000/api/coordinaciones/${coordinacion.id}/estado`, { estado })
            cargar()
        } catch {
            alert('Error al cambiar estado')
        }
    }

    useEffect(() => { cargar() }, [])

    if (cargando) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'monospace' }}>
            Cargando...
        </div>
    )

    // Reorder so the dashboard-selected period opens first in every module
    const coordsOrdenadas = coordinacion
        ? [coordinacion, ...coordinaciones.filter(c => c.id !== coordinacion.id)]
        : coordinaciones

    if (vista === 'perfil-docente' && docenteSeleccionado)
        return <PerfilDocente
            docente={docenteSeleccionado}
            coordinacion={coordinacion}
            onVolver={() => { setVista('docentes') }}
        />
    if (vista === 'docentes')
        return <MisDocentes
            coordinacion={coordinacion}
            coordinaciones={coordsOrdenadas}
            onVolver={() => { setVista('dashboard'); cargar() }}
            onEditarPerfil={(docente) => { setDocenteSeleccionado(docente); setVista('perfil-docente') }}
        />
    if (vista === 'grupos')           return <Grupos           coordinacion={coordinacion} coordinaciones={coordsOrdenadas} onVolver={() => { setVista('dashboard'); cargar() }} />
    if (vista === 'disponibilidades') return <Disponibilidades coordinacion={coordinacion} coordinaciones={coordsOrdenadas} onVolver={() => { setVista('dashboard'); cargar() }} />
    if (vista === 'aulas')            return <Aulas            coordinacion={coordinacion} coordinaciones={coordsOrdenadas} onVolver={() => { setVista('dashboard'); cargar() }} />
    if (vista === 'carga')            return <CargaAcademica   coordinacion={coordinacion} coordinaciones={coordsOrdenadas} onVolver={() => { setVista('dashboard'); cargar() }} />
    if (vista === 'materiasEspecialidades') return <MateriasEspecialidades coordinacion={coordinacion} onVolver={() => { setVista('dashboard'); cargar() }} />
    if (vista === 'horario')          return <Horario          coordinacion={coordinacion} coordinaciones={coordsOrdenadas} onVolver={() => { setVista('dashboard'); cargar() }} />

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>FROM SCHEDULE — Coordinador</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span>{usuario?.nombre}</span>
                    <button onClick={logout} style={{ padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: '0.5rem', border: 'none', backgroundColor: '#221F20', color: 'white' }}>
                        Cerrar sesión
                    </button>
                </div>
            </div>

            <div style={{ padding: '2rem' }}>
                {!coordinacion && (
                    <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', textAlign: 'center' }}>
                        <h3>Sin coordinación asignada</h3>
                        <p style={{ color: '#636466' }}>El administrador aún no te ha asignado una coordinación.</p>
                    </div>
                )}

                {coordinacion && (
                    <>
                        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>

                            {/* Selector de periodo — visible solo cuando hay más de una coordinación */}
                            {coordinaciones.length > 1 && (
                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #eee', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.78rem', color: '#636466', fontWeight: 'bold' }}>Periodo:</span>
                                    {coordinaciones.map(c => (
                                        <button key={c.id} onClick={() => setCoordinacion(c)}
                                            style={{
                                                padding: '0.3rem 0.8rem', fontSize: '0.78rem', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: 'bold',
                                                backgroundColor: coordinacion.id === c.id ? '#FCB814' : '#eee',
                                                color:           coordinacion.id === c.id ? '#221F20' : '#636466'
                                            }}>
                                            {c.periodo.nombre}
                                            {c.estado !== 'ABIERTO' && ' 🔒'}
                                            <span style={{ marginLeft: '0.4rem', fontSize: '0.7rem', opacity: 0.8 }}>
                                                ({c.docentes?.length || 0}d · {c.grupos?.length || 0}g)
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                                        <h3 style={{ margin: 0 }}>{coordinacion.programa?.nombre}</h3>
                                        <span style={{ fontSize: '0.75rem', backgroundColor: '#eee', padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>
                                            {coordinacion.programa?.tipo}
                                        </span>
                                        <span style={{ fontSize: '0.75rem', backgroundColor: colorEstado(coordinacion.estado), padding: '0.2rem 0.5rem', borderRadius: '0.4rem', fontWeight: 'bold' }}>
                                            {coordinacion.estado}
                                        </span>
                                    </div>
                                    <p style={{ margin: 0, color: '#636466', fontSize: '0.85rem' }}>
                                        📅 {coordinacion.periodo?.nombre}
                                    </p>
                                </div>
                                {coordinacion.estado === 'ABIERTO' && (
                                    <button
                                        onClick={() => { if (confirm('¿Cerrar tu parte?')) cambiarEstado('CERRADO') }}
                                        style={{ padding: '0.75rem 1.5rem', backgroundColor: '#81C99C', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                        ✅ Cerrar mi parte
                                    </button>
                                )}
                                {coordinacion.estado === 'CERRADO' && (
                                    <button
                                        onClick={() => { if (confirm('¿Solicitar reapertura?')) cambiarEstado('REAPERTURA_SOLICITADA') }}
                                        style={{ padding: '0.75rem 1.5rem', backgroundColor: '#F26649', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                        🔓 Solicitar reapertura
                                    </button>
                                )}
                                {coordinacion.estado === 'REAPERTURA_SOLICITADA' && (
                                    <div style={{ padding: '0.75rem 1.5rem', backgroundColor: '#F26649', color: 'white', borderRadius: '0.5rem', fontWeight: 'bold', fontSize: '0.85rem' }}>
                                        ⏳ Reapertura solicitada...
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                <h3>👨‍🏫 Mis docentes</h3>
                                <p style={{ color: '#636466' }}>Seleccionar docentes para este periodo</p>
                                <p style={{ color: '#FCB814', fontWeight: 'bold' }}>{coordinacion.docentes?.length || 0} docentes asignados</p>
                                <button onClick={() => setVista('docentes')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Gestionar
                                </button>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                <h3>👥 Grupos</h3>
                                <p style={{ color: '#636466' }}>Definir grupos y cantidad de alumnos</p>
                                <p style={{ color: '#FCB814', fontWeight: 'bold' }}>{coordinacion.grupos?.length || 0} grupos definidos</p>
                                <button onClick={() => setVista('grupos')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Gestionar
                                </button>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                <h3>📅 Disponibilidades</h3>
                                <p style={{ color: '#636466' }}>Registrar horarios de docentes</p>
                                <button onClick={() => setVista('disponibilidades')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Gestionar
                                </button>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                <h3>📋 Carga académica</h3>
                                <p style={{ color: '#636466' }}>Revisar y ajustar asignaciones</p>
                                <button onClick={() => setVista('carga')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Revisar
                                </button>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                <h3>🏫 Aulas</h3>
                                <p style={{ color: '#636466' }}>Seleccionar aulas para mi programa</p>
                                <button onClick={() => setVista('aulas')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Gestionar
                                </button>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                <h3>📚 Materias y especialidades</h3>
                                <p style={{ color: '#636466' }}>Asignar especialidades a las materias</p>
                                <button onClick={() => setVista('materiasEspecialidades')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Gestionar
                                </button>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', border: '2px solid #81C99C' }}>
                                <h3>📊 Resumen</h3>
                                <p style={{ color: '#636466' }}>Ver estado general de mi coordinación</p>
                                <div style={{ fontSize: '0.85rem' }}>
                                    <div>👨‍🏫 {coordinacion.docentes?.length || 0} docentes</div>
                                    <div>👥 {coordinacion.grupos?.length || 0} grupos</div>
                                </div>
                            </div>

                            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', border: '2px solid #3D7B93' }}>
                                <h3>🗓️ Horario generado</h3>
                                <p style={{ color: '#636466' }}>Ver horarios por grupo y por docente</p>
                                <button onClick={() => setVista('horario')} style={{ padding: '0.5rem 1rem', backgroundColor: '#3D7B93', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Ver horarios
                                </button>
                            </div>

                        </div>
                    </>
                )}
            </div>
        </div>
    )
}