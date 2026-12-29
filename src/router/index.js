import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', component: () => import('../views/LoginView.vue'), meta: { guest: true } },
  { path: '/register', component: () => import('../views/RegisterView.vue'), meta: { guest: true } },
  { path: '/dashboard', component: () => import('../views/DashboardView.vue'), meta: { title: '总览工作台', requiresAuth: true } },
  { path: '/tasks', component: () => import('../views/TasksView.vue'), meta: { title: '我的任务', requiresAuth: true } },
  { path: '/schedule', component: () => import('../views/ScheduleView.vue'), meta: { title: '日程安排', requiresAuth: true } },
  { path: '/planning', component: () => import('../views/PlanningView.vue'), meta: { title: '智能规划', requiresAuth: true } },
  { path: '/journal', component: () => import('../views/JournalView.vue'), meta: { title: '个人记录', requiresAuth: true } },
  { path: '/habits', component: () => import('../views/HabitsView.vue'), meta: { title: '习惯追踪', requiresAuth: true } },
  { path: '/study', component: () => import('../views/StudyView.vue'), meta: { title: '项目与学习空间', requiresAuth: true } },
  { path: '/study/projects/:id', component: () => import('../views/ProjectDetailView.vue'), meta: { title: '项目详情', requiresAuth: true } },
  { path: '/stats', component: () => import('../views/StatsView.vue'), meta: { title: '效率统计', requiresAuth: true } },
  { path: '/settings', component: () => import('../views/SettingsView.vue'), meta: { title: '个人设置', requiresAuth: true } },
]
const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes })
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.token) return '/login'
  if (to.meta.guest && auth.token) return '/dashboard'
})
export default router
