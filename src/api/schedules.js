import http from './http'
export const getSchedules=()=>http.get('/schedules')
export const createSchedule=(data)=>http.post('/schedules',data)
export const updateSchedule=(id,data)=>http.put(`/schedules/${id}`,data)
export const deleteSchedule=(id)=>http.delete(`/schedules/${id}`)
