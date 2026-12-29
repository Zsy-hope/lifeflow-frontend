import http from './http'
export const getTasks=(status)=>http.get('/tasks',{params:status===undefined?{}:{status}})
export const createTask=(data)=>http.post('/tasks',data)
export const updateTask=(id,data)=>http.put(`/tasks/${id}`,data)
export const completeTask=(id)=>http.patch(`/tasks/${id}/complete`)
export const deleteTask=(id)=>http.delete(`/tasks/${id}`)
