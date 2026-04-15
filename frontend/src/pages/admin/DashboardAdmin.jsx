import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import Programas      from './Programas'
import Docentes       from './Docentes'
import Edificios      from './Edificios'
import Periodos       from './Periodos'
import Coordinaciones from './Coordinaciones'
import Especialidades from './Especialidades'
import GenerarHorarios      from './GenerarHorarios'
import CargaAcademicaAdmin  from './CargaAcademicaAdmin'

export default function DashboardAdmin() {
    const { usuario, logout } = useAuth()
    const [vista, setVista] = useState('dashboard')

    if (vista === 'programas')       return <Programas       onVolver={() => setVista('dashboard')} />
    if (vista === 'docentes')        return <Docentes        onVolver={() => setVista('dashboard')} />
    if (vista === 'edificios')       return <Edificios       onVolver={() => setVista('dashboard')} />
    if (vista === 'periodos')        return <Periodos        onVolver={() => setVista('dashboard')} />
    if (vista === 'coordinaciones')  return <Coordinaciones  onVolver={() => setVista('dashboard')} />
    if (vista === 'especialidades')  return <Especialidades  onVolver={() => setVista('dashboard')} />
    if (vista === 'generar')         return <GenerarHorarios     onVolver={() => setVista('dashboard')} />
    if (vista === 'carga-admin')     return <CargaAcademicaAdmin onVolver={() => setVista('dashboard')} />

    return (
        <div style={{ fontFamily: 'monospace', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>

            <div style={{ backgroundColor: '#FCB814', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0 }}>FROM SCHEDULE — Administrador</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span>{usuario?.nombre}</span>
                    <button onClick={logout} style={{ padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: '0.5rem', border: 'none', backgroundColor: '#221F20', color: 'white' }}>
                        Cerrar sesión
                    </button>
                </div>
            </div>

            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>🏫 Programas educativos</h3>
                    <p style={{ color: '#636466' }}>Gestionar carreras, maestrías y doctorado</p>
                    <button onClick={() => setVista('programas')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Administrar
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>👨‍🏫 Docentes</h3>
                    <p style={{ color: '#636466' }}>Gestionar perfiles y sindicalizados</p>
                    <button onClick={() => setVista('docentes')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Administrar
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>🎓 Especialidades</h3>
                    <p style={{ color: '#636466' }}>Gestionar catálogo de especialidades</p>
                    <button onClick={() => setVista('especialidades')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Administrar
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>🏢 Edificios y salones</h3>
                    <p style={{ color: '#636466' }}>Gestionar espacios físicos</p>
                    <button onClick={() => setVista('edificios')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Administrar
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>📅 Periodos</h3>
                    <p style={{ color: '#636466' }}>Configurar cuatrimestres activos</p>
                    <button onClick={() => setVista('periodos')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Administrar
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>📊 Coordinaciones</h3>
                    <p style={{ color: '#636466' }}>Ver estado de todos los programas</p>
                    <button onClick={() => setVista('coordinaciones')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Ver estado
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>📋 Carga académica</h3>
                    <p style={{ color: '#636466' }}>Ver asignaciones de todas las coordinaciones por periodo</p>
                    <button onClick={() => setVista('carga-admin')} style={{ padding: '0.5rem 1rem', backgroundColor: '#FCB814', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Ver cargas
                    </button>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', border: '2px solid #FCB814' }}>
                    <h3>⚙️ Generar horarios</h3>
                    <p style={{ color: '#636466' }}>Ejecutar el algoritmo de generación</p>
                    <button onClick={() => setVista('generar')} style={{ padding: '0.5rem 1rem', backgroundColor: '#221F20', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>
                        Ejecutar
                    </button>
                </div>

            </div>
        </div>
    )
}