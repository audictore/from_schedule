import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(null)
    const [cargando, setCargando] = useState(true)

    useEffect(() => {
        try {
            const u = localStorage.getItem('usuario')
            const t = localStorage.getItem('token')
            if (u && t) setUsuario(JSON.parse(u))
        } catch {
            localStorage.clear()
        } finally {
            setCargando(false)
        }
    }, [])

    const login = (datos) => {
        localStorage.setItem('token',   datos.token)
        localStorage.setItem('usuario', JSON.stringify(datos.usuario))
        setUsuario(datos.usuario)
    }

    const logout = () => {
        localStorage.clear()
        setUsuario(null)
    }

    return (
        <AuthContext.Provider value={{ usuario, login, logout, cargando }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)
