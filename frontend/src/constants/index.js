// Konstanta global aplikasi

export const APP_NAME = 'WAN Factory Premix'

// Feature flag: kolom Aditif + popup input lot aditif (belum dibangun)
export const ADITIF_ENABLED = import.meta.env.VITE_ADITIF_ENABLED === 'true'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://services.ama.id'
export const API_PRINT_URL = import.meta.env.VITE_API_PRINT_URL || 'http://localhost:3001/print'

// Backend lokal (cycle timbangan, SSE, print). Otomasi cycle hidup di backend, bukan di browser.
export const API_LOCAL_URL = import.meta.env.VITE_API_LOCAL_URL || 'http://localhost:3001'

// Produk ERP per timbangan
export const VARIANT_PRODUCT = {
  kapur: 'WAN Kapur 200 mesh (CaCO3) Curah',
  semen: 'WAN Semen Abu-abu OPC Tipe I-Curah',
}
