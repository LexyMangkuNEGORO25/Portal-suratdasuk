import { useContext } from 'react'
import { DataContext } from '../context/DataContext'

export default function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData harus digunakan di dalam DataProvider')
  return context
}
