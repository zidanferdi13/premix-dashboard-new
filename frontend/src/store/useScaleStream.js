import { useEffect, useState } from 'react'
import { API_LOCAL_URL } from '../constants'

const EMPTY = { status: {}, connected: false }

// Live data timbangan dari backend (SSE). EventSource reconnect sendiri; backend kirim snapshot tiap connect.
export function useScaleStream() {
    const [data, setData] = useState(EMPTY)
    useEffect(() => {
        const es = new EventSource(`${API_LOCAL_URL}/scale/stream`)
        es.onmessage = (e) => setData(JSON.parse(e.data))
        es.onerror = () => setData((d) => (d.connected ? { ...d, connected: false } : d))
        return () => es.close()
    }, [])
    return data
}
