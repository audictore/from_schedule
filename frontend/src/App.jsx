import { useState } from 'react'
import axios from 'axios'
import { AuthProvider, useAuth } from './context/AuthContext'
import DashboardAdmin from './pages/admin/DashboardAdmin'
import DashboardCoordinador from './pages/coordinador/DashboardCoordinador'

function Login() {
    const { login } = useAuth()
    const [email,    setEmail]    = useState('')
    const [password, setPassword] = useState('')
    const [error,    setError]    = useState('')

    const handleLogin = async (e) => {
        e.preventDefault()
        setError('')
        try {
            const res = await axios.post('http://localhost:3000/api/auth/login', {
                email, password
            })
            login(res.data)
        } catch {
            setError('Credenciales incorrectas')
        }
    }

    return (
        <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100vh', fontFamily:'monospace', backgroundColor:'#221F20' }}>
            <div style={{ width:'340px', backgroundColor:'white', padding:'2rem', borderRadius:'1rem', boxShadow:'0 4px 20px rgba(0,0,0,0.3)' }}>
                <h2 style={{ textAlign:'center', marginBottom:'1.5rem' }}>FROM SCHEDULE</h2>
                <form onSubmit={handleLogin}>
                    <div style={{ marginBottom:'1rem' }}>
                        <label style={{ display:'block', marginBottom:'0.25rem' }}>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            style={{ width:'100%', padding:'0.5rem', borderRadius:'0.5rem', border:'1px solid #ccc', boxSizing:'border-box' }}
                            required
                        />
                    </div>
                    <div style={{ marginBottom:'1rem' }}>
                        <label style={{ display:'block', marginBottom:'0.25rem' }}>Contraseña</label>
                        <input
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            style={{ width:'100%', padding:'0.5rem', borderRadius:'0.5rem', border:'1px solid #ccc', boxSizing:'border-box' }}
                            required
                        />
                    </div>
                    {error && <p style={{ color:'red', textAlign:'center' }}>{error}</p>}
                    <button type="submit" style={{ width:'100%', padding:'0.75rem', backgroundColor:'#FCB814', border:'none', borderRadius:'0.5rem', cursor:'pointer', fontWeight:'bold', fontSize:'1rem' }}>
                        Entrar
                    </button>
                </form>
            </div>
        </div>
    )
}

function Rutas() {
    const { usuario, cargando } = useAuth()
    if (cargando) return <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100vh' }}>Cargando...</div>
    if (!usuario) return <Login />
    if (usuario.rol === 'ADMIN') return <DashboardAdmin />
    if (usuario.rol === 'COORDINADOR') return <DashboardCoordinador />
    return <Login />
}

export default function App() {
    return (
        <AuthProvider>
            <Rutas />
        </AuthProvider>
    )
}