import http from './http'
export const getRecommendations = () => http.get('/planning/recommendations')
export const getDailyPlan = (date) => http.get('/planning/daily', { params: date ? { date } : {} })
export const getPlanningWindows = (date) => http.get('/planning/windows', { params: date ? { date } : {} })
