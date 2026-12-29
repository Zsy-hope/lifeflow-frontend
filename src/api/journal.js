import http from './http'
export const getJournalEntries = (params = {}) => http.get('/journal', { params })
export const getJournalStats = () => http.get('/journal/stats')
export const createJournalEntry = (data) => http.post('/journal', data)
export const updateJournalEntry = (id, data) => http.put(`/journal/${id}`, data)
export const deleteJournalEntry = (id) => http.delete(`/journal/${id}`)
