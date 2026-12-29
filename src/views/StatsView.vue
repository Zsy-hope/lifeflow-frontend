<script setup>
import { onMounted, onBeforeUnmount, ref, computed, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import http from '../api/http'
import AppFrame from '../components/AppFrame.vue'

const d = ref({})
const loading = ref(false)
const rate = computed(() => d.value.taskTotal ? Math.round(d.value.taskDone / d.value.taskTotal * 100) : 0)
const taskTrendEl = ref(null), studyTrendEl = ref(null), statusEl = ref(null), categoryEl = ref(null)
const charts = []
const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return x.toLocaleDateString('sv-SE') })
const dayLabel = v => v ? v.slice(5).replace('-', '/') : ''
function disposeCharts() { charts.splice(0).forEach(c => c.dispose()) }
function renderCharts() {
  disposeCharts()
  const taskMap = new Map((d.value.weeklyTasks || []).map(x => [String(x.day), Number(x.total || 0)]))
  const studyMap = new Map((d.value.weeklyStudy || []).map(x => [String(x.day), Number(x.minutes || 0)]))
  const base = { animationDuration: 450, textStyle: { fontFamily: 'Inter, "Microsoft YaHei", sans-serif' }, grid: { left: 38, right: 18, top: 28, bottom: 28 } }
  const create = (el, option) => { if (!el) return; const c = echarts.init(el); c.setOption(option); charts.push(c) }
  create(taskTrendEl.value, { ...base, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: days.map(dayLabel), boundaryGap: false, axisLine: { lineStyle: { color: '#e8edf3' } }, axisLabel: { color: '#8b96a5' } }, yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { color: '#8b96a5' } }, series: [{ name: '完成任务', type: 'line', smooth: true, data: days.map(x => taskMap.get(x) || 0), symbolSize: 7, lineStyle: { width: 3, color: '#6f91b8' }, itemStyle: { color: '#6f91b8' }, areaStyle: { color: 'rgba(111,145,184,.12)' } }] })
  create(studyTrendEl.value, { ...base, tooltip: { trigger: 'axis', valueFormatter: v => `${v} 分钟` }, xAxis: { type: 'category', data: days.map(dayLabel), axisLine: { lineStyle: { color: '#e8edf3' } }, axisLabel: { color: '#8b96a5' } }, yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { color: '#8b96a5' } }, series: [{ name: '投入时间', type: 'bar', barMaxWidth: 28, data: days.map(x => studyMap.get(x) || 0), itemStyle: { color: '#91a9c7', borderRadius: [5, 5, 0, 0] } }] })
  const pie = (el, data) => create(el, { tooltip: { trigger: 'item' }, legend: { bottom: 0, textStyle: { color: '#7e8998' } }, series: [{ type: 'pie', radius: ['48%', '72%'], center: ['50%', '43%'], avoidLabelOverlap: true, itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 5 }, label: { formatter: '{b}  {d}%', color: '#5c6878' }, data }] })
  pie(statusEl.value, (d.value.taskStatus || []).map(x => ({ name: x.name, value: Number(x.value || 0) })))
  pie(categoryEl.value, (d.value.taskCategory || []).map(x => ({ name: x.name, value: Number(x.value || 0) })))
}
async function load() { loading.value = true; try { d.value = await http.get('/stats/overview'); await nextTick(); renderCharts() } catch (e) { ElMessage.error(e.message || '统计数据加载失败') } finally { loading.value = false } }
function resize() { charts.forEach(c => c.resize()) }
onMounted(() => { load(); window.addEventListener('resize', resize) })
onBeforeUnmount(() => { window.removeEventListener('resize', resize); disposeCharts() })
</script>
<template>
  <AppFrame>
    <div class="lf-page-head"><div><h1>效率统计</h1><p>用数据回顾任务完成、时间投入与日常积累。</p></div><el-button :loading="loading" @click="load">刷新数据</el-button></div>
    <div class="stat-grid" v-loading="loading">
      <div class="stat-card"><div class="stat-top">任务总数</div><div class="stat-number">{{ d.taskTotal ?? '—' }}</div></div>
      <div class="stat-card"><div class="stat-top">已完成任务</div><div class="stat-number">{{ d.taskDone ?? '—' }}</div></div>
      <div class="stat-card"><div class="stat-top">任务完成率</div><div class="stat-number">{{ rate }}%</div></div>
      <div class="stat-card"><div class="stat-top">学习时长</div><div class="stat-number">{{ Math.round((d.studyMinutes || 0) / 60 * 10) / 10 }}h</div></div>
      <div class="stat-card"><div class="stat-top">个人记录</div><div class="stat-number">{{ d.journalCount ?? '—' }}</div></div>
      <div class="stat-card"><div class="stat-top">习惯打卡</div><div class="stat-number">{{ d.habitCheckins ?? '—' }}</div></div>
    </div>
    <div class="chart-grid">
      <section class="lf-panel chart-panel"><div class="chart-title"><h3>近 7 日任务完成趋势</h3><span>单位：项</span></div><div ref="taskTrendEl" class="chart"></div></section>
      <section class="lf-panel chart-panel"><div class="chart-title"><h3>近 7 日时间投入</h3><span>单位：分钟</span></div><div ref="studyTrendEl" class="chart"></div></section>
      <section class="lf-panel chart-panel"><div class="chart-title"><h3>任务状态分布</h3><span>全部任务</span></div><div ref="statusEl" class="chart pie-chart"></div></section>
      <section class="lf-panel chart-panel"><div class="chart-title"><h3>事务类型分布</h3><span>按任务分类</span></div><div ref="categoryEl" class="chart pie-chart"></div></section>
    </div>
  </AppFrame>
</template>
<style scoped>
.stat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:18px}.stat-card{background:#fff;border:1px solid #edf0f4;border-radius:12px;padding:18px 20px}.stat-top{color:#8a93a2;font-size:13px}.stat-number{font-size:27px;font-weight:680;margin-top:10px;color:#29394f}.chart-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.lf-panel{background:#fff;border:1px solid #e9edf2;border-radius:10px;padding:18px;margin:0}.chart-title{display:flex;align-items:center;justify-content:space-between}.chart-title h3{font-size:15px;color:#34445a;margin:0}.chart-title span{font-size:11px;color:#98a2af}.chart{height:270px;width:100%}.pie-chart{height:300px}@media(max-width:800px){.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.chart-grid{grid-template-columns:1fr}}@media(max-width:480px){.stat-grid{grid-template-columns:1fr 1fr}.stat-card{padding:14px}}
</style>
