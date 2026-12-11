import {useEffect, useState} from 'react'

type Health = { status: string; database: string }

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetch('/api/health')
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`)   // 500, 404 і т.д. вважаємо помилкою
                return res.json() as Promise<Health>
            })
            .then(setHealth)
            .catch((e: Error) => setError(e.message))
    }, [])

    return (
    <>
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
            <h1 className="mb-4 text-2xl font-semibold text-slate-800">Messenger</h1>
            {health && <p className="text-emerald-600">Backend is working, BD is: {health.database}</p>}
            {error && <p className="text-red-600">Backend error: {error}</p>}
            {!health && !error && <p className="text-slate-500">Checking...</p>}
        </div>
    </>
  )
}

export default App
