<script setup>
import { reactive, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ElMessage } from 'element-plus'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const form = reactive({ username: '', password: '', nickname: '' })

async function submit() {
  if (!form.username || !form.password || !form.nickname) return ElMessage.warning('请完整填写注册信息')
  if (form.password.length < 8) return ElMessage.warning('密码至少需要 8 位')
  loading.value = true
  try {
    await auth.register(form)
    ElMessage.success('注册成功，欢迎加入 LifeFlow')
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
      <p>记录想法、安排时间、持续成为更好的自己。</p>
      <div class="brand-orbit orbit-one"></div>
      <div class="brand-orbit orbit-two"></div>
    </section>
    <section class="auth-panel">
      <div class="auth-card">
        <div class="eyebrow">CREATE YOUR SPACE</div>
        <h1>创建个人空间</h1>
        <p class="muted">只需几步，开启你的数字生活管理。</p>
        <el-form label-position="top" @submit.prevent="submit">
          <el-form-item label="昵称">
            <el-input v-model="form.nickname" size="large" placeholder="你希望如何称呼自己" />
          </el-form-item>
          <el-form-item label="用户名">
            <el-input v-model="form.username" size="large" placeholder="3～50 位字母、数字或下划线" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" size="large" type="password" show-password placeholder="至少 8 位" @keyup.enter="submit" />
          </el-form-item>
          <el-button class="primary-button" type="primary" size="large" :loading="loading" @click="submit">创建账户</el-button>
        </el-form>
        <div class="auth-switch">已经有账户？<RouterLink to="/login">返回登录</RouterLink></div>
      </div>
    </section>
  </main>
</template>
