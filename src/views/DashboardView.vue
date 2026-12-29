<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AppFrame from '../components/AppFrame.vue'
import { useAuthStore } from '../stores/auth'
import { getDashboard } from '../api/dashboard'

const auth=useAuthStore(), router=useRouter(), loading=ref(false), data=ref(null)
const todayText=computed(()=>new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date()))
const greeting=computed(()=>{const h=new Date().getHours();return h<11?'早上好':h<14?'中午好':h<18?'下午好':'晚上好'})
const stats=computed(()=>data.value?.stats||{})
async function load(){loading.value=true;try{data.value=await getDashboard()}catch(e){ElMessage.error(e.message||'工作台加载失败')}finally{loading.value=false}}
function go(path){router.push(path)}
onMounted(load)
</script>
<template>
<AppFrame>
<div class="page-content dashboard-page" v-loading="loading">
  <section class="welcome-row"><div><div class="eyebrow">{{todayText}}</div><h1>{{greeting}}，{{auth.user?.nickname||'朋友'}} <span class="wave">✦</span></h1><p class="muted">把重要的事情安排好，也给生活留一点空间。</p></div><el-button plain @click="load">刷新工作台</el-button></section>
  <section class="dash-stats">
    <div class="dash-stat"><span>待完成任务</span><strong>{{stats.pendingTasks??0}}</strong><small>当前所有未完成任务</small></div>
    <div class="dash-stat"><span>今日已完成</span><strong>{{stats.completedToday??0}}</strong><small>今天完成的任务</small></div>
    <div class="dash-stat"><span>逾期任务</span><strong>{{stats.overdueTasks??0}}</strong><small>建议优先处理</small></div>
    <div class="dash-stat"><span>本周完成</span><strong>{{stats.completedThisWeek??0}}</strong><small>本周累计完成任务</small></div>
  </section>
  <section class="dash-columns">
    <div class="dash-panel"><div class="dash-panel-head"><div><h3>今日任务</h3><p>按综合优先级展示待办事项</p></div><el-button text type="primary" @click="go('/tasks')">全部任务 →</el-button></div>
      <div v-if="data?.todayTasks?.length" class="dash-list"><div v-for="t in data.todayTasks" :key="t.id" class="dash-list-item"><div class="task-dot"></div><div class="dash-item-main"><strong>{{t.title}}</strong><small>{{t.category||'生活'}} · {{t.estimatedMinutes||30}} 分钟</small></div><el-tag size="small" effect="plain">{{Math.round(t.score*100)}} 分</el-tag></div></div><el-empty v-else description="今天还没有待办任务" :image-size="64" />
    </div>
    <div class="dash-panel"><div class="dash-panel-head"><div><h3>今日日程</h3><p>已安排的时间与活动</p></div><el-button text type="primary" @click="go('/schedule')">查看日程 →</el-button></div>
      <div v-if="data?.todaySchedules?.length" class="dash-list"><div v-for="s in data.todaySchedules" :key="s.id" class="dash-list-item"><div class="time-label">{{String(s.startTime).slice(11,16)}}</div><div class="dash-item-main"><strong>{{s.title}}</strong><small>{{String(s.endTime).slice(11,16)}} 结束</small></div></div></div><el-empty v-else description="今天还没有安排日程" :image-size="64" />
    </div>
  </section>
  <section class="dash-columns lower">
    <div class="dash-panel"><div class="dash-panel-head"><div><h3>智能推荐</h3><p>多维优先级算法筛选出的重点任务</p></div><el-button text type="primary" @click="go('/planning')">进入智能规划 →</el-button></div>
      <div v-if="data?.recommendations?.length" class="recommend-list"><div v-for="(r,i) in data.recommendations" :key="r.id" class="recommend-item"><span class="recommend-rank">0{{i+1}}</span><div class="dash-item-main"><strong>{{r.title}}</strong><small>{{r.reason}}</small></div><b>{{Math.round(r.score*100)}}<small>分</small></b></div></div><el-empty v-else description="暂无可推荐任务" :image-size="64" />
    </div>
    <div class="dash-panel"><div class="dash-panel-head"><div><h3>最近记录</h3><p>最近更新的个人记录</p></div><el-button text type="primary" @click="go('/journal')">全部记录 →</el-button></div>
      <div v-if="data?.recentEntries?.length" class="dash-list"><div v-for="n in data.recentEntries" :key="n.id" class="dash-list-item"><div class="record-icon">▤</div><div class="dash-item-main"><strong>{{n.title}}</strong><small>{{n.category}} · {{String(n.updatedAt).slice(0,10)}}</small></div></div></div><el-empty v-else description="还没有个人记录" :image-size="64" />
    </div>
  </section>
  <section class="dash-footer"><div><strong>习惯打卡</strong><p>今日已打卡 {{stats.habitCheckins??0}} / {{stats.habits??0}} 项习惯</p></div><el-button type="primary" plain @click="go('/habits')">管理习惯</el-button></section>
</div>
</AppFrame>
</template>
<style scoped>
.dashboard-page{max-width:1240px;margin:0 auto}.dash-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin:28px 0}.dash-stat,.dash-panel,.dash-footer{background:var(--el-bg-color);border:1px solid var(--el-border-color-lighter);border-radius:14px;padding:20px}.dash-stat{display:flex;flex-direction:column;gap:8px}.dash-stat>span{font-size:13px;color:var(--el-text-color-secondary)}.dash-stat strong{font-size:30px;font-weight:650;letter-spacing:-1px}.dash-stat small,.dash-panel-head p,.dash-item-main small,.dash-footer p{color:var(--el-text-color-secondary);font-size:12px}.dash-columns{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px}.dash-panel-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.dash-panel-head h3{font-size:16px;margin:0 0 5px}.dash-panel-head p{margin:0}.dash-list{display:flex;flex-direction:column}.dash-list-item{display:flex;align-items:center;gap:12px;padding:13px 0;border-top:1px solid var(--el-border-color-extra-light)}.dash-item-main{display:flex;flex:1;min-width:0;flex-direction:column;gap:5px}.dash-item-main strong{font-size:13px;font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.task-dot{width:8px;height:8px;border-radius:50%;background:#8298c5}.time-label{font-size:13px;font-weight:600;color:#7186b8;min-width:44px}.record-icon{width:28px;height:28px;border-radius:8px;background:#eef2f9;color:#7186b8;display:grid;place-items:center}.recommend-list{display:flex;flex-direction:column}.recommend-item{display:flex;align-items:center;gap:12px;padding:13px 0;border-top:1px solid var(--el-border-color-extra-light)}.recommend-rank{font-size:12px;color:#8195bc;font-weight:700}.recommend-item>b{font-size:17px;color:#7186b8}.recommend-item>b small{font-size:10px;font-weight:400}.dash-footer{display:flex;align-items:center;justify-content:space-between}.dash-footer p{margin:6px 0 0}@media(max-width:850px){.dash-stats{grid-template-columns:repeat(2,1fr)}.dash-columns{grid-template-columns:1fr}}@media(max-width:480px){.dash-stats{gap:8px}.dash-stat,.dash-panel{padding:14px}}
</style>
