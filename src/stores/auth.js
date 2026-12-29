import { defineStore } from 'pinia'
import { loginApi, registerApi, getMeApi } from '../api/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('lifeflow_token') || '',
    user: JSON.parse(localStorage.getItem('lifeflow_user') || 'null')
  }),
  actions: {
    saveAuth(data) {
      this.token = data.token
      this.user = data.user
      localStorage.setItem('lifeflow_token', data.token)
      localStorage.setItem('lifeflow_user', JSON.stringify(data.user))
    },
    async login(form) {
      const data = await loginApi(form)
      this.saveAuth(data)
    },
    async register(form) {
      const data = await registerApi(form)
      this.saveAuth(data)
    },
    async refreshProfile() {
      if (!this.token) return
      this.user = await getMeApi()
      localStorage.setItem('lifeflow_user', JSON.stringify(this.user))
    },
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem('lifeflow_token')
      localStorage.removeItem('lifeflow_user')
    }
  }
})
