export const CLUSTERS = [
  {
    id: 'K1',
    code: 'K1',
    name: 'Manajemen',
    label: 'K1 - Manajemen',
    description: 'Manajemen, Tata Usaha, dan administrasi umum',
    color: '#2563eb',
  },
  {
    id: 'K2',
    code: 'K2',
    name: 'Ibu dan Anak',
    label: 'K2 - Ibu dan Anak',
    description: 'Pelayanan kesehatan ibu, anak, dan keluarga berencana',
    color: '#db2777',
  },
  {
    id: 'K3',
    code: 'K3',
    name: 'Usia Dewasa dan Lansia',
    label: 'K3 - Usia Dewasa dan Lansia',
    description: 'Pelayanan kesehatan usia dewasa dan lanjut usia',
    color: '#d97706',
  },
  {
    id: 'K4',
    code: 'K4',
    name: 'Penyakit Menular',
    label: 'K4 - Penyakit Menular',
    description: 'Pencegahan dan pengendalian penyakit menular',
    color: '#059669',
  },
  {
    id: 'K5',
    code: 'K5',
    name: 'Lintas Klaster',
    label: 'K5 - Lintas Klaster',
    description: 'Program lintas klaster, promosi kesehatan, dan penunjang',
    color: '#7c3aed',
  },
]

export const clusterMap = Object.fromEntries(CLUSTERS.map((cluster) => [cluster.id, cluster]))

export function getCluster(clusterId) {
  return clusterMap[clusterId] || null
}

export function getClusterLabel(clusterId) {
  return clusterMap[clusterId]?.label || 'Tidak ada klaster'
}
