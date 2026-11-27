import { useState, useEffect, useCallback } from 'react'
import type { Transaction } from '../types/finance'
import { createSeedTransactions } from '../data/seedData'

const STORAGE_KEY = 'tungpom_transactions_v1'
const INIT_KEY = 'tungpom_initialized_v1'

function loadInitialTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const initialized = localStorage.getItem(INIT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed
      }
    }
    if (!initialized) {
      const seeded = createSeedTransactions()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
      localStorage.setItem(INIT_KEY, '1')
      return seeded
    }
    return []
  } catch {
    return createSeedTransactions()
  }
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>(loadInitialTransactions)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions))
      localStorage.setItem(INIT_KEY, '1')
      setStorageWarning(null)
    } catch {
      // Fallback if localStorage quota exceeded due to slip images:
      // keep metadata and drop older slip images
      try {
        const trimmed = transactions.map((tx, idx) =>
          idx > 10 ? { ...tx, slipImage: undefined } : tx,
        )
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
        setStorageWarning('พื้นที่จัดเก็บใกล้เต็ม ระบบเก็บรูปสลิปเฉพาะรายการล่าสุดไว้ให้แล้ว')
      } catch {
        setStorageWarning('ไม่สามารถบันทึกข้อมูลลง LocalStorage ได้ในขณะนี้')
      }
    }
  }, [transactions])

  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>) => {
      const newTx: Transaction = {
        ...input,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      }
      setTransactions((prev) => [newTx, ...prev])
      return newTx
    },
    [],
  )

  const addTransactionsBatch = useCallback(
    (inputs: Omit<Transaction, 'id' | 'createdAt'>[]) => {
      if (inputs.length === 0) return []
      const nowMs = Date.now()
      const created: Transaction[] = inputs.map((input, idx) => ({
        ...input,
        id: `tx-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date(nowMs + idx).toISOString(),
      }))
      setTransactions((prev) => [...created, ...prev])
      return created
    },
    [],
  )

  const updateTransaction = useCallback(
    (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === id ? { ...tx, ...updates } : tx)),
      )
    },
    [],
  )

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id))
  }, [])

  const resetToDemo = useCallback(() => {
    const seeded = createSeedTransactions()
    setTransactions(seeded)
  }, [])

  const clearAll = useCallback(() => {
    setTransactions([])
  }, [])

  const importTransactions = useCallback((items: Transaction[]) => {
    const valid = items.filter(
      (i) =>
        i &&
        typeof i.id === 'string' &&
        (i.type === 'income' || i.type === 'expense') &&
        typeof i.amount === 'number' &&
        typeof i.date === 'string',
    )
    setTransactions(valid)
    return valid.length
  }, [])

  return {
    transactions,
    storageWarning,
    addTransaction,
    addTransactionsBatch,
    updateTransaction,
    deleteTransaction,
    resetToDemo,
    clearAll,
    importTransactions,
  }
}
