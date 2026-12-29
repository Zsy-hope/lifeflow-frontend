<script setup>
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
const auth=useAuthStore(),router=useRouter()
function logout(){auth.logout();router.push('/login')}
function goSettings(){router.push('/settings')}
</script>
<template>
<div class="lf-shell">
  <aside class="lf-side">
    <div class="lf-brand"><b>L</b> LifeFlow</div>
    <div class="lf-label">WORKSPACE</div>
    <router-link to="/dashboard">◫　总览工作台</router-link>
    <router-link to="/planning">✧　智能规划</router-link>
    <router-link to="/tasks">☷　我的任务</router-link>
    <router-link to="/schedule">▦　日程安排</router-link>
    <div class="lf-label">PERSONAL</div>
    <router-link to="/study">▤　知识笔记</router-link>
    <router-link to="/journal">◷　个人记录</router-link>
    <router-link to="/habits">◎　习惯追踪</router-link>
    <router-link to="/stats">▥　效率统计</router-link>
  </aside>
  <main class="lf-main">
    <header class="lf-top">
      <div class="top-location">个人空间　/　{{ $route.meta.title || 'LifeFlow' }}</div>
      <span class="top-caption">PERSONAL WORKSPACE</span>
      <el-dropdown trigger="click" @command="command => command==='settings' ? goSettings() : logout()">
        <button class="profile-trigger" type="button">
          <el-avatar :size="30">{{ (auth.user?.nickname||auth.user?.username||'L').slice(0,1).toUpperCase() }}</el-avatar>
          <span>{{auth.user?.nickname||auth.user?.username||'LifeFlow 用户'}}</span>
          <span class="profile-caret">⌄</span>
        </button>
        <template #dropdown><el-dropdown-menu><el-dropdown-item command="settings">个人设置</el-dropdown-item><el-dropdown-item divided command="logout">退出登录</el-dropdown-item></el-dropdown-menu></template>
      </el-dropdown>
    </header>
    <section class="lf-content"><slot /></section>
  </main>
</div>
</template>
<style>
.lf-shell{min-height:100vh;background:#f7f8fa;display:flex;color:#202735}.lf-side{width:236px;background:#fff;border-right:1px solid #e9edf2;padding:26px 16px;display:flex;flex-direction:column;gap:9px;position:fixed;inset:0 auto 0 0}.lf-brand{font-size:20px;font-weight:750;padding:0 10px 28px;display:flex;align-items:center;gap:10px}.lf-brand b{background:#5b70e8;color:#fff;border-radius:10px;padding:7px 11px}.lf-label{font-size:10px;letter-spacing:1.5px;color:#a0a8b5;padding:12px 10px 4px}.lf-side a{padding:11px 12px;border-radius:9px;color:#687386;text-decoration:none;font-size:14px;white-space:nowrap;transition:background .18s,color .18s}.lf-side a:hover{background:#f6f7fb;color:#39445a}.lf-side a.router-link-active{background:#eef1ff;color:#5266d8;font-weight:650}.lf-main{margin-left:236px;width:calc(100% - 236px)}.lf-top{height:62px;background:#fff;border-bottom:1px solid #edf0f4;padding:0 34px;display:flex;align-items:center;gap:18px;color:#8a93a2;font-size:13px}.top-caption{margin-left:auto;font-size:10px;letter-spacing:1px}.profile-trigger{display:flex;align-items:center;gap:9px;border:0;background:transparent;color:#526174;font-size:13px;cursor:pointer;padding:5px 8px;border-radius:8px}.profile-trigger:hover{background:#f5f7fa}.profile-caret{font-size:16px;color:#98a3b2;line-height:1}.profile-trigger :deep(.el-avatar){background:#e8eef7;color:#58769b;font-weight:650}.lf-content{max-width:1180px;margin:auto;padding:34px}.lf-page-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:26px}.lf-page-head h1{font-size:27px;margin:0 0 8px;font-weight:700}.lf-page-head p{color:#8b94a3;margin:0;font-size:13px}.lf-panel{background:#fff;border:1px solid #edf0f4;border-radius:14px;padding:22px;margin-bottom:18px}.lf-muted{color:#98a1af;font-size:13px}@media(max-width:800px){.lf-side{width:190px}.lf-main{margin-left:190px;width:calc(100% - 190px)}.lf-content{padding:20px}.lf-top{padding:0 18px}}@media(max-width:560px){.lf-side{width:64px;padding:18px 7px;overflow:hidden}.lf-brand{padding:0 5px 24px;font-size:0}.lf-brand b{font-size:16px}.lf-label{font-size:0;padding:8px 0}.lf-side a{font-size:0;text-align:center;padding:12px 4px}.lf-side a::first-letter{font-size:17px}.lf-main{margin-left:64px;width:calc(100% - 64px)}.lf-top{padding:0 12px}.top-caption{display:none}.profile-trigger span{display:none}.lf-content{padding:16px}}
</style>
