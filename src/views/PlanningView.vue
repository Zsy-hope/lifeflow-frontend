<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import AppFrame from '../components/AppFrame.vue'
import { getRecommendations, getDailyPlan, getPlanningWindows } from '../api/planning'
import http from '../api/http'
import { completeTask } from '../api/tasks'
import { createSchedule } from '../api/schedules'

const today = new Date().toLocaleDateString('sv-SE')
const selectedDate = ref(today)
const recs = ref([])
const plan = ref({ items: [], unscheduled: [], unscheduledCount: 0 })
const windows = ref([])
const loading = ref(false)
const completingIds = ref(new Set())
const windowDialog = ref(false)
const manualDialog = ref(false)
const manualSaving = ref(false)
const manualForm = ref({ taskId: null, title: '', description: '', startTime: '', endTime: '' })
const windowForm = ref({ date: today, startTime: '', endTime: '', label: '可用时间' })

const scheduledMinutes = computed(() => (plan.value.items || []).reduce((sum, item) => {
  return sum + Math.max(0, (new Date(item.endTime) - new Date(item.startTime)) / 60000)
}, 0))
const maxScore = computed(() => Math.max(1, ...recs.value.map(x => Number(x.score || 0))))
const scoreGroups = computed(() => {
  const groups = [
    { label: '高优先级', count: recs.value.filter(x => x.score >= 0.75).length, color: '#536f9e' },
    { label: '中优先级', count: recs.value.filter(x => x.score >= 0.5 && x.score < 0.75).length, color: '#91a6c5' },
    { label: '低优先级', count: recs.value.filter(x => x.score < 0.5).length, color: '#c5cfdd' }
  ]
  const total = Math.max(1, recs.value.length)
  return groups.map(x => ({ ...x, percent: x.count / total * 100 }))
})

async function load() {
  loading.value = true
  try {
    const [recommendations, daily, availableWindows] = await Promise.all([
      getRecommendations(), getDailyPlan(selectedDate.value), getPlanningWindows(selectedDate.value)
    ])
    recs.value = Array.isArray(recommendations) ? recommendations : []
    plan.value = daily || { items: [], unscheduled: [], unscheduledCount: 0 }
    windows.value = Array.isArray(availableWindows) ? availableWindows : []
  } catch (error) {
    ElMessage.error(error.message || '规划数据加载失败')
  } finally {
    loading.value = false
  }
}


async function markComplete(taskId) {
  if (!taskId || completingIds.value.has(taskId)) return
  const next = new Set(completingIds.value); next.add(taskId); completingIds.value = next
  try {
    await completeTask(taskId)
    ElMessage.success('任务已完成，工作台与统计数据将在刷新后同步更新')
    await load()
  } catch (error) { ElMessage.error(error.message || '完成任务失败') }
  finally { const ids = new Set(completingIds.value); ids.delete(taskId); completingIds.value = ids }
}


function localDateTime(date, hour, minute = '00') { return `${date}T${hour}:${minute}:00` }
function openManualArrange(row) {
  const task = row?.task || {}
  const start = new Date(); start.setMinutes(0, 0, 0); start.setHours(start.getHours() + 1)
  const end = new Date(start.getTime() + Math.max(15, Number(task.estimatedMinutes || 60)) * 60000)
  const fmt = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:00`
  manualForm.value = { taskId: task.id, title: task.title || '', description: task.description || '手动安排的任务时间', startTime: fmt(start), endTime: fmt(end) }
  manualDialog.value = true
}
async function saveManualArrange() {
  try {
    if (!manualForm.value.startTime || !manualForm.value.endTime) throw new Error('请选择开始和结束时间')
    if (new Date(manualForm.value.endTime) <= new Date(manualForm.value.startTime)) throw new Error('结束时间必须晚于开始时间')
    manualSaving.value = true
    await createSchedule(manualForm.value)
    ElMessage.success('已手动安排任务，日程已锁定，智能规划会避开该时间')
    manualDialog.value = false
    await load()
  } catch (error) { ElMessage.error(error.message || '手动安排失败') }
  finally { manualSaving.value = false }
}

async function addWindow() {
  try {
    if (!windowForm.value.startTime || !windowForm.value.endTime) throw new Error('请选择完整的开始和结束时间')
    if (new Date(windowForm.value.endTime) <= new Date(windowForm.value.startTime)) throw new Error('结束时间必须晚于开始时间')
    await http.post('/planning/windows', windowForm.value)
    windowDialog.value = false
    await load()
    ElMessage.success('可用时间已添加')
  } catch (error) { ElMessage.error(error.message || '添加失败') }
}

async function deleteWindow(id) {
  try {
    await http.delete(`/planning/windows/${id}`)
    await load()
    ElMessage.success('可用时间已删除')
  } catch (error) { ElMessage.error(error.message || '删除失败') }
}

async function savePlan() {
  try {
    if (!plan.value.items?.length) return ElMessage.warning('当前没有可保存的安排')
    await http.post('/planning/save', { items: plan.value.items })
    ElMessage.success('规划结果已保存到日程')
    await load()
  } catch (error) { ElMessage.error(error.message || '保存失败') }
}

function formatTime(value) {
  if (!value) return '--:--'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value).slice(11, 16) : date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
}
function duration(item) {
  return Math.max(0, Math.round((new Date(item.endTime) - new Date(item.startTime)) / 60000))
}
function scorePercent(value) { return Math.round(Number(value || 0) * 100) }
function dimensionRows(row) {
  const d = row?.dimensions || {}
  return [
    { key:'importance', label:'重要程度', weight:30 },
    { key:'urgency', label:'紧急程度', weight:25 },
    { key:'dueRisk', label:'截止风险', weight:20 },
    { key:'goalRelevance', label:'目标关联度', weight:15 },
    { key:'timeFit', label:'时间适配度', weight:10 }
  ].map(x => ({...x, score:Math.round(Number(d[x.key] || 0)*100), contribution:(Number(d[`${x.key}Contribution`] || 0)*100).toFixed(1)}))
}
function changeDate() { windowForm.value.date = selectedDate.value; load() }
function openWindowDialog() {
  windowForm.value = { date: selectedDate.value, startTime: `${selectedDate.value}T09:00:00`, endTime: `${selectedDate.value}T12:00:00`, label: '可用时间' }
  windowDialog.value = true
}
onMounted(load)
</script>

<template>
  <AppFrame>
    <div class="lf-page-head planning-head">
      <div><h1>智能规划</h1><p>结合任务优先级、前置依赖、可用时间与已有日程，生成可执行的时间安排。</p></div>
      <div class="head-actions">
        <el-date-picker v-model="selectedDate" type="date" value-format="YYYY-MM-DD" :clearable="false" @change="changeDate" />
        <el-button @click="openWindowDialog">设置可用时间</el-button>
        <el-button type="primary" :loading="loading" @click="load">重新规划</el-button>
      </div>
    </div>

    <div class="planning-stats" v-loading="loading">
      <div class="planning-stat"><span>待规划任务</span><strong>{{ recs.length }}</strong><small>尚未完成的任务</small></div>
      <div class="planning-stat"><span>已安排任务</span><strong>{{ plan.items?.length || 0 }}</strong><small>当前日期可执行安排</small></div>
      <div class="planning-stat"><span>未安排任务</span><strong :class="{ warning: plan.unscheduledCount > 0 }">{{ plan.unscheduledCount || 0 }}</strong><small>需调整时间或依赖</small></div>
      <div class="planning-stat"><span>安排时长</span><strong>{{ (scheduledMinutes / 60).toFixed(1) }}<em>h</em></strong><small>不含任务间缓冲</small></div>
    </div>

    <div class="planning-grid">
      <section class="lf-panel schedule-panel">
        <div class="panel-heading"><div><h3>当日时间安排</h3><p>{{ selectedDate }} · 按任务依赖与空闲时间排序</p></div><el-button v-if="plan.items?.length" type="primary" plain @click="savePlan">确认并保存计划</el-button></div>
        <div v-if="windows.length" class="window-list"><span class="lf-muted">可用时间</span><el-tag v-for="w in windows" :key="w.id" closable @close="deleteWindow(w.id)">{{ formatTime(w.start_time) }}–{{ formatTime(w.end_time) }}</el-tag></div>
        <el-alert v-if="plan.unscheduledCount" :title="`还有 ${plan.unscheduledCount} 项任务未能安排，请查看下方原因。`" type="warning" :closable="false" show-icon />
        <div v-if="plan.items?.length" class="timeline">
          <div v-for="(item, index) in plan.items" :key="item.taskId" class="timeline-row">
            <div class="timeline-time"><b>{{ formatTime(item.startTime) }}</b><span>{{ formatTime(item.endTime) }}</span></div>
            <div class="timeline-line"><i :class="{ last: index === plan.items.length - 1 }"></i><span>{{ index + 1 }}</span></div>
            <div class="timeline-card"><div class="task-line"><strong>{{ item.title }}</strong><div class="task-actions"><el-tag size="small" type="info">{{ duration(item) }} 分钟</el-tag><el-button size="small" type="success" plain :loading="completingIds.has(item.taskId)" @click="markComplete(item.taskId)">完成</el-button></div></div><div class="task-meta"><span>优先级 {{ scorePercent(item.score) }} 分</span><el-progress :percentage="scorePercent(item.score)" :show-text="false" :stroke-width="5" /></div></div>
          </div>
        </div>
        <el-empty v-else description="所选日期暂无可安排任务，请检查待办任务和可用时间" />
        <div v-if="plan.unscheduled?.length" class="blocked-list"><h4>暂未安排</h4><div v-for="item in plan.unscheduled" :key="item.taskId" class="blocked-item"><strong>{{ item.title }}</strong><span>{{ item.reason }}</span></div></div>
      </section>

      <aside class="lf-panel insight-panel">
        <h3>优先级概览</h3><p class="panel-subtitle">按综合评分分布</p>
        <div v-if="recs.length" class="score-distribution"><div v-for="group in scoreGroups" :key="group.label" class="score-group"><div><span>{{ group.label }}</span><b>{{ group.count }}</b></div><div class="score-track"><i :style="{ width: `${group.percent}%`, background: group.color }"></i></div></div></div>
        <el-empty v-else description="暂无待办任务" :image-size="72" />
        <el-divider />
        <h3>推荐处理顺序</h3><p class="panel-subtitle">综合重要性、紧急程度、截止风险、目标关联度和时间适配度</p>
        <div v-if="recs.length" class="recommend-list"><div v-for="(item, index) in recs.slice(0, 6)" :key="item.task?.id || index" class="recommend-item"><span class="rank">{{ index + 1 }}</span><div class="recommend-content"><strong>{{ item.task?.title || '未命名任务' }}</strong><small>{{ item.reason || '综合评分推荐' }}</small></div><b>{{ scorePercent(item.score) }}</b></div></div>
        <el-empty v-else description="创建任务后生成优先级建议" :image-size="72" />
      </aside>
    </div>
    <section class="lf-panel recommendation-panel"><div class="panel-heading"><div><h3>任务优先级明细</h3><p>评分越高，越建议优先处理</p></div></div>
      <el-table :data="recs" v-loading="loading" stripe row-key="task.id">
        <el-table-column type="expand"><template #default="s"><div class="dimension-detail"><div class="dimension-title">五维评分构成 <span>各维度得分 × 对应权重</span></div><div class="dimension-grid"><div v-for="d in dimensionRows(s.row)" :key="d.key" class="dimension-item"><div><span>{{d.label}}</span><b>{{d.score}}分</b></div><el-progress :percentage="d.score" :show-text="false" :stroke-width="6"/><small>权重 {{d.weight}}% · 贡献 {{d.contribution}}分</small></div></div><p class="dimension-reason">推荐依据：{{s.row.reason || '综合任务属性、截止风险与时间适配度计算'}}</p></div></template></el-table-column>
        <el-table-column type="index" label="#" width="52"/><el-table-column label="任务" min-width="190"><template #default="s"><strong>{{ s.row.task?.title }}</strong><div class="lf-muted">{{ s.row.task?.category || '未分类' }}</div></template></el-table-column><el-table-column label="综合得分" width="115"><template #default="s"><div class="score-cell"><b>{{ scorePercent(s.row.score) }}</b><span>/ 100</span></div></template></el-table-column><el-table-column label="评分进度" min-width="140"><template #default="s"><el-progress :percentage="scorePercent(s.row.score)" :show-text="false" :stroke-width="7" /></template></el-table-column><el-table-column prop="reason" label="推荐理由" min-width="200" show-overflow-tooltip/><el-table-column label="手动安排" width="125" fixed="right"><template #default="s"><el-button size="small" type="primary" plain :disabled="!s.row.task || s.row.task.status===1" @click="openManualArrange(s.row)">安排时间</el-button></template></el-table-column><template #empty><el-empty description="暂无待办任务"/></template></el-table>
    </section>

    <el-dialog v-model="manualDialog" title="手动安排任务" width="500px">
      <el-form label-position="top">
        <el-form-item label="任务"><el-input :model-value="manualForm.title" disabled /></el-form-item>
        <el-form-item label="开始时间"><el-date-picker v-model="manualForm.startTime" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" style="width:100%" /></el-form-item>
        <el-form-item label="结束时间"><el-date-picker v-model="manualForm.endTime" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" style="width:100%" /></el-form-item>
        <p class="lf-muted">手动安排会作为锁定日程保存，后续智能规划将自动避开该时间。</p>
      </el-form>
      <template #footer><el-button @click="manualDialog=false">取消</el-button><el-button type="primary" :loading="manualSaving" @click="saveManualArrange">确认安排</el-button></template>
    </el-dialog>
    <el-dialog v-model="windowDialog" title="设置可用时间" width="480px">
      <el-form label-position="top"><el-form-item label="日期"><el-date-picker v-model="windowForm.date" type="date" value-format="YYYY-MM-DD" style="width:100%"/></el-form-item><el-form-item label="开始时间"><el-date-picker v-model="windowForm.startTime" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" style="width:100%"/></el-form-item><el-form-item label="结束时间"><el-date-picker v-model="windowForm.endTime" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" style="width:100%"/></el-form-item><el-form-item label="说明"><el-input v-model="windowForm.label" maxlength="80"/></el-form-item></el-form>
      <template #footer><el-button @click="windowDialog=false">取消</el-button><el-button type="primary" @click="addWindow">保存时间</el-button></template>
    </el-dialog>
  </AppFrame>
</template>

<style scoped>
.planning-head{align-items:flex-start}.head-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.planning-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:18px 0}.planning-stat{background:#fff;border:1px solid #e9edf2;border-radius:10px;padding:17px 19px;display:flex;flex-direction:column;gap:5px}.planning-stat span,.planning-stat small{font-size:12px;color:#8792a2}.planning-stat strong{font-size:27px;line-height:1.25;color:#28384f;font-weight:650}.planning-stat strong.warning{color:#b77936}.planning-stat em{font-size:14px;font-style:normal;margin-left:3px}.planning-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(280px,.85fr);gap:16px}.lf-panel{background:#fff;border:1px solid #e9edf2;border-radius:10px;padding:20px;margin-bottom:16px}.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.panel-heading h3,.insight-panel h3{margin:0;color:#27364b;font-size:16px}.panel-heading p,.panel-subtitle{font-size:12px;color:#8a95a4;margin:6px 0 0}.window-list{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:18px 0}.timeline{margin-top:20px}.timeline-row{display:grid;grid-template-columns:66px 24px minmax(0,1fr);gap:10px;min-height:82px}.timeline-time{display:flex;flex-direction:column;gap:4px;padding-top:15px;font-size:12px;color:#53647a}.timeline-time span{color:#9aa4b2}.timeline-line{position:relative;display:flex;justify-content:center}.timeline-line:before{content:'';position:absolute;top:0;bottom:0;width:1px;background:#dce4ee}.timeline-line i{position:absolute;top:0;bottom:0;width:1px;background:#dce4ee}.timeline-line i.last{bottom:50%}.timeline-line span{z-index:1;margin-top:13px;width:22px;height:22px;border-radius:50%;background:#edf2f8;color:#506b91;border:1px solid #dce5f0;text-align:center;line-height:20px;font-size:11px}.timeline-card{border:1px solid #edf0f4;border-radius:8px;padding:12px 14px;margin-bottom:12px}.task-line{display:flex;justify-content:space-between;gap:10px;align-items:center}.task-actions{display:flex;align-items:center;gap:8px}.task-line strong,.recommend-content strong{font-size:13px;color:#34445a}.task-meta{display:flex;align-items:center;gap:10px;margin-top:9px;font-size:11px;color:#8a95a4}.task-meta :deep(.el-progress){width:110px}.blocked-list{border-top:1px solid #edf0f4;margin-top:14px;padding-top:14px}.blocked-list h4{margin:0 0 8px;font-size:13px;color:#59697d}.blocked-item{display:flex;justify-content:space-between;gap:12px;padding:8px 0;font-size:12px;border-bottom:1px solid #f1f3f6}.blocked-item strong{color:#48596f}.blocked-item span{color:#a07845;text-align:right}.score-distribution{display:flex;flex-direction:column;gap:15px;margin:22px 0}.score-group>div:first-child{display:flex;justify-content:space-between;font-size:12px;color:#69788c;margin-bottom:7px}.score-group b{color:#35465c}.score-track{height:7px;border-radius:10px;background:#f0f2f5;overflow:hidden}.score-track i{display:block;height:100%;border-radius:10px}.recommend-list{margin-top:12px}.recommend-item{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #f0f2f5}.rank{width:22px;height:22px;border-radius:6px;background:#eff3f8;color:#627c9e;text-align:center;line-height:22px;font-size:11px}.recommend-content{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}.recommend-content small{font-size:11px;color:#97a1ae;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.recommend-item>b{font-size:14px;color:#506b91}.dimension-detail{padding:16px 22px;background:#fafbfd;border:1px solid #edf0f4;border-radius:8px}.dimension-title{font-size:13px;font-weight:650;color:#40536a;margin-bottom:14px}.dimension-title span{font-weight:400;color:#98a2af;margin-left:8px}.dimension-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}.dimension-item>div{display:flex;justify-content:space-between;gap:5px;font-size:12px;color:#68788c;margin-bottom:7px}.dimension-item b{color:#4d6f96}.dimension-item small{display:block;color:#9aa4b1;font-size:11px;margin-top:5px}.dimension-reason{font-size:12px;color:#77879a;margin:12px 0 0}.recommendation-panel{padding-bottom:8px}.score-cell b{font-size:15px;color:#4f6c94}.score-cell span{font-size:11px;color:#9aa4b2}@media(max-width:900px){.dimension-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.planning-grid{grid-template-columns:1fr}.planning-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.planning-head,.head-actions{display:flex;flex-direction:column;align-items:stretch}.planning-stats{grid-template-columns:1fr 1fr}.lf-panel{padding:14px}.blocked-item{flex-direction:column;gap:3px}.blocked-item span{text-align:left}}
</style>
