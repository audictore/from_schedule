export function PeriodoSelector({ coordinaciones, coordSel, onChange }) {
    if (!coordinaciones || coordinaciones.length === 0) return null
    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            padding: '0.6rem 1.5rem', backgroundColor: '#f9f9f9',
            borderBottom: '1px solid #eee'
        }}>
            <label style={{ fontSize: '0.8rem', color: '#636466', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                Periodo:
            </label>
            <select
                value={coordSel.id}
                onChange={e => {
                    const c = coordinaciones.find(c => c.id === parseInt(e.target.value))
                    if (c) onChange(c)
                }}
                style={{
                    padding: '0.35rem 0.6rem', fontSize: '0.82rem',
                    borderRadius: '0.4rem', border: '1px solid #ccc',
                    backgroundColor: 'white', cursor: 'pointer',
                    fontFamily: 'monospace', maxWidth: '320px'
                }}
            >
                {coordinaciones.map(c => (
                    <option key={c.id} value={c.id}>
                        {c.periodo.nombre}{c.estado !== 'ABIERTO' ? ' 🔒' : ''}
                    </option>
                ))}
            </select>
            {coordSel.estado !== 'ABIERTO' && (
                <span style={{ fontSize: '0.78rem', color: '#636466' }}>
                    🔒 Solo lectura
                </span>
            )}
        </div>
    )
}

export function BannerSoloLectura() {
    return (
        <div style={{
            margin: '0.75rem 1.5rem 0',
            padding: '0.6rem 1rem',
            backgroundColor: '#f5f5f5',
            borderRadius: '0.5rem',
            border: '1px solid #ddd',
            fontSize: '0.82rem',
            color: '#636466',
            display: 'flex', alignItems: 'center', gap: '0.5rem'
        }}>
            🔒 <strong>Periodo cerrado</strong> — Vista de solo lectura
        </div>
    )
}
