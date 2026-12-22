// Konstanta global aplikasi

export const APP_NAME = 'WAN Factory Premix'

// Feature flag: kolom Aditif + popup input lot aditif (belum dibangun)
export const ADITIF_ENABLED = import.meta.env.VITE_ADITIF_ENABLED === 'true'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://services.ama.id'
export const API_PRINT_URL = import.meta.env.VITE_API_PRINT_URL || 'http://localhost:3001/print'
