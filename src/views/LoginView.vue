<script setup>
import { reactive, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ElMessage } from 'element-plus'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

async function submit() {
  if (!form.username || !form.password) return ElMessage.warning('请填写用户名和密码')
  loading.value = true
  try {
    await auth.login(form)
    ElMessage.success('欢迎回来')
    router.push('/dashboard')
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-brand">
      <div class="brand-mark">L</div>
      <div class="brand-title">LifeFlow</div>
      <p>把生活理清楚，让每一天更有方向。</p>
      <div class="brand-orbit orbit-one"></div>
      <div class="brand-orbit orbit-two"></div>
    </section>
    <section class="auth-panel">
      <div class="auth-card">
        <div class="eyebrow">PERSONAL WORKSPACE</div>
        <h1>欢迎回来</h1>
        <p class="muted">登录 LifeFlow，继续管理你的每一天。</p>
        <el-form label-position="top" @submit.prevent="submit">
          <el-form-item label="用户名">
            <el-input v-model="form.username" size="large" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" size="large" type="password" show-password placeholder="请输入密码" @keyup.enter="submit" />
          </el-form-item>
          <el-button class="primary-button" type="primary" size="large" :loading="loading" @click="submit">登录</el-button>
        </el-form>
        <div class="auth-switch">还没有账户？<RouterLink to="/register">创建账户</RouterLink></div>
      </div>
    </section>
  </main>
</template>
