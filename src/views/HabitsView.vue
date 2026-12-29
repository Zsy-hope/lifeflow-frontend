<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import http from '../api/http'
import AppFrame from '../components/AppFrame.vue'

const rows = ref([])
const checkins = ref([])
const loading = ref(false)
const dialog = ref(false)
const checkinDialog = ref(false)
const selectedHabit = ref(null)
const checkinForm = ref({ amount: 1, note: '' })
const form = ref({ name: '', description: '', frequency: 'DAILY', targetCount: 1, habitType: 'SIMPLE', targetUnit: '次' })

const today = new Date()
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
const todayKey = dateKey(today)
const monday = new Date(today)
monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
monday.setHours(0,0,0,0)
const weekStart = dateKey(monday)
const rangeStart = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 89))
const weekDays = computed(() => Array.from({length:7}, (_,i) => { const d=new Date(monday); d.setDate(monday.getDate()+i); return { key:dateKey(d), label:['一','二','三','四','五','六','日'][i] } }))

async function load() {
  loading.value = true
  try {
    const [habitData, checkinData] = await Promise.all([
      http.get('/habits'),
      http.get('/habits/checkins', { params: { from: rangeStart, to: todayKey } })
    ])
    rows.value = habitData || []
    checkins.value = checkinData || []
  } catch (e) { ElMessage.error(e.message || '习惯数据加载失败') }
  finally { loading.value = false }
}
function habitLogs(habit, from = rangeStart, to = todayKey) {
  return checkins.value.filter(x => Number(x.habit_id) === Number(habit.id) && String(x.checkin_date).slice(0,10) >= from && String(x.checkin_date).slice(0,10) <= to)
}
function amountOf(logs) { return logs.reduce((sum, x) => sum + Number(x.amount || 1), 0) }
function targetOf(habit) { return Math.max(1, Number(habit.target_count || 1)) }
function isWeekly(habit) { return String(habit.frequency).toUpperCase() === 'WEEKLY' }
function weekAmount(habit) { return amountOf(habitLogs(habit, weekStart, todayKey)) }
function weeklyTarget(habit) { return targetOf(habit) * (isWeekly(habit) ? 1 : 7) }
function progress(habit) { return Math.min(100, Math.round(weekAmount(habit) / weeklyTarget(habit) * 100)) }
function weekCount(habit) { return habitLogs(habit, weekStart, todayKey).length }
function checkedToday(habit) { return habitLogs(habit, todayKey, todayKey).length > 0 }
function streak(habit) {
  const dates = new Set(habitLogs(habit, rangeStart, todayKey).map(x => String(x.checkin_date).slice(0,10)))
  let cursor = new Date(today)
  if (!dates.has(dateKey(cursor))) cursor.setDate(cursor.getDate()-1)
  let count = 0
  while (dates.has(dateKey(cursor)) && count < 90) { count++; cursor.setDate(cursor.getDate()-1) }
  return count
}
const totalCheckins = computed(() => checkins.value.length)
const todayCount = computed(() => checkins.value.filter(x => String(x.checkin_date).slice(0,10) === todayKey).length)
const weeklyDone = computed(() => rows.value.filter(h => progress(h) >= 100).length)
const weeklyRate = computed(() => rows.value.length ? Math.round(rows.value.reduce((s,h)=>s+progress(h),0)/rows.value.length) : 0)
const trend = computed(() => Array.from({length:7}, (_,i) => {
  const d = new Date(monday); d.setDate(monday.getDate()+i); const key=dateKey(d)
  return { ...weekDays.value[i], count: checkins.value.filter(x=>String(x.checkin_date).slice(0,10)===key).length }
}))
const maxTrend = computed(() => Math.max(1, ...trend.value.map(x=>x.count)))
function openCreate() { form.value = { name:'', description:'', frequency:'DAILY', targetCount:1, habitType:'SIMPLE', targetUnit:'次' }; dialog.value=true }
async function save() {
  if (!form.value.name.trim()) return ElMessage.warning('请填写习惯名称')
  try { await http.post('/habits', form.value); dialog.value=false; ElMessage.success('习惯已创建'); await load() }
  catch(e) { ElMessage.error(e.message || '创建失败') }
}
async function openCheckin(habit) {
  selectedHabit.value=habit
  if (String(habit.habit_type || 'SIMPLE').toUpperCase() !== 'QUANTIFIED') {
    try {
      await http.post(`/habits/${habit.id}/checkin`, { date: todayKey })
      ElMessage.success('打卡成功')
      await load()
    } catch(e) { ElMessage.error(e.message || '打卡失败') }
    return
  }
  checkinForm.value={amount:1,note:''}; checkinDialog.value=true
}
async function submitCheckin() {
  if (!selectedHabit.value) return
  const amount = Number(checkinForm.value.amount)
  if (!Number.isFinite(amount) || amount <= 0) return ElMessage.warning('完成量必须大于 0')
  try {
    await http.post(`/habits/${selectedHabit.value.id}/checkin`, { date: todayKey, amount, note: checkinForm.value.note })
    checkinDialog.value=false; ElMessage.success('打卡记录已保存'); await load()
  } catch(e) { ElMessage.error(e.message || '打卡失败') }
}
async function remove(habit) {
  try { await ElMessageBox.confirm(`确定停用「${habit.name}」吗？历史打卡记录会保留。`, '停用习惯', { type:'warning' }); await http.delete(`/habits/${habit.id}`); ElMessage.success('已停用'); await load() }
  catch(e) { if (e !== 'cancel') ElMessage.error(e.message || '操作失败') }
}
onMounted(load)
</script>

<template>
  <AppFrame>
    <div class="lf-page-head habit-head">
      <div><h1>习惯管理</h1><p>追踪日常节奏，看看坚持正在带来怎样的变化。</p></div>
      <el-button type="primary" @click="openCreate">新增习惯</el-button>
    </div>

    <div class="habit-overview" v-loading="loading">
      <section class="overview-card"><span>当前习惯</span><strong>{{ rows.length }}</strong><small>持续进行中的习惯</small></section>
      <section class="overview-card"><span>今日打卡</span><strong>{{ todayCount }}</strong><small>今日已留下的记录</small></section>
      <section class="overview-card"><span>本周目标达成</span><strong>{{ weeklyDone }}<i> / {{ rows.length }}</i></strong><small>已达到本周目标的习惯</small></section>
      <section class="overview-card"><span>近 90 天打卡</span><strong>{{ totalCheckins }}</strong><small>累计记录次数</small></section>
    </div>

    <div class="habit-insight-grid">
      <section class="habit-panel weekly-panel">
        <div class="panel-title"><div><h3>本周坚持情况</h3><p>按周一至周日统计，周目标按整周累计</p></div><strong>{{ weeklyRate }}%</strong></div>
        <el-progress :percentage="weeklyRate" :show-text="false" :stroke-width="9" />
        <div class="week-chart">
          <div v-for="day in trend" :key="day.key" class="week-column">
            <span class="bar-count">{{ day.count || '' }}</span>
            <div class="bar-track"><i :style="{height: `${day.count / maxTrend * 100}%`}" /></div>
            <span class="bar-label">周{{ day.label }}</span>
          </div>
        </div>
      </section>
      <section class="habit-panel summary-panel">
        <div class="panel-title"><div><h3>目标完成概览</h3><p>每个习惯的本周目标进度</p></div></div>
        <div v-if="rows.length" class="summary-list">
          <div v-for="habit in rows" :key="habit.id" class="summary-row">
            <div class="summary-name"><strong>{{ habit.name }}</strong><span>{{ weekAmount(habit) }} / {{ weeklyTarget(habit) }} {{ habit.target_unit || '次' }}</span></div>
            <el-progress :percentage="progress(habit)" :show-text="true" :stroke-width="7" />
          </div>
        </div>
        <el-empty v-else description="创建习惯后显示目标进度" :image-size="62" />
      </section>
    </div>

    <section class="habit-panel habit-list-panel">
      <div class="panel-title"><div><h3>我的习惯</h3><p>记录每日行动，也可以按周累计完成目标</p></div><span class="muted-note">近 90 天连续记录统计</span></div>
      <div v-if="rows.length" class="habit-cards">
        <article v-for="habit in rows" :key="habit.id" class="habit-card">
          <div class="habit-card-top">
            <div class="habit-mark">{{ (habit.name || '习').slice(0,1) }}</div>
            <div class="habit-title"><strong>{{ habit.name }}</strong><span>{{ habit.description || '保持节奏，持续积累' }}</span></div>
            <el-tag size="small" effect="plain" type="info">{{ isWeekly(habit) ? '每周目标' : '每日目标' }} · {{ String(habit.habit_type || 'SIMPLE').toUpperCase() === 'QUANTIFIED' ? '量化打卡' : '简单打卡' }}</el-tag>
          </div>
          <div class="habit-metrics">
            <div><strong>{{ weekAmount(habit) }}<small> / {{ weeklyTarget(habit) }}</small></strong><span>本周累计</span></div>
            <div><strong>{{ streak(habit) }}<small> 天</small></strong><span>当前连续打卡</span></div>
            <div><strong>{{ habit.checkin_count || 0 }}</strong><span>历史打卡次数</span></div>
          </div>
          <div class="habit-progress-line"><el-progress :percentage="progress(habit)" :show-text="false" :stroke-width="7"/><span>{{ progress(habit) }}%</span></div>
          <div class="habit-card-actions">
            <span :class="checkedToday(habit) ? 'checked-label' : 'pending-label'">{{ checkedToday(habit) ? '今日已记录' : '今日尚未记录' }}</span>
            <div><el-button size="small" type="primary" plain @click="openCheckin(habit)">{{ checkedToday(habit) ? '今日已打卡' : '打卡' }}</el-button><el-button size="small" text type="danger" @click="remove(habit)">停用</el-button></div>
          </div>
        </article>
      </div>
      <el-empty v-else description="还没有习惯，创建第一个想坚持的目标吧" />
    </section>

    <el-dialog v-model="dialog" title="新增习惯" width="460px">
      <el-form label-position="top">
        <el-form-item label="习惯名称"><el-input v-model="form.name" maxlength="100" placeholder="例如：阅读、运动、喝水" /></el-form-item>
        <el-form-item label="简单说明"><el-input v-model="form.description" maxlength="500" placeholder="写下你希望坚持它的原因（选填）" /></el-form-item>
        <el-form-item label="打卡方式"><el-radio-group v-model="form.habitType"><el-radio-button value="SIMPLE">简单打卡</el-radio-button><el-radio-button value="QUANTIFIED">填写完成量</el-radio-button></el-radio-group></el-form-item>
        <el-form-item label="目标周期"><el-radio-group v-model="form.frequency"><el-radio-button value="DAILY">每日</el-radio-button><el-radio-button value="WEEKLY">每周累计</el-radio-button></el-radio-group></el-form-item>
        <el-form-item :label="form.frequency === 'WEEKLY' ? '每周目标' : '每日目标'"><el-input-number v-model="form.targetCount" :min="1" :max="10000" /></el-form-item><el-form-item v-if="form.habitType === 'QUANTIFIED'" label="目标单位"><el-select v-model="form.targetUnit" style="width:100%"><el-option v-for="unit in ['分钟','小时','次','杯','页','公里','个']" :key="unit" :label="unit" :value="unit" /></el-select></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">创建习惯</el-button></template>
    </el-dialog>

    <el-dialog v-model="checkinDialog" title="记录本次完成量" width="420px">
      <div class="checkin-habit-name">{{ selectedHabit?.name }} <span>{{ todayKey }}</span></div>
      <el-form label-position="top"><el-form-item :label="`本次完成量（${selectedHabit?.target_unit || '次'}）`"><el-input-number v-model="checkinForm.amount" :min="0.1" :max="10000" :step="1" :precision="1" /></el-form-item><el-form-item label="备注（选填）"><el-input v-model="checkinForm.note" type="textarea" :rows="2" maxlength="500" placeholder="例如：慢跑 30 分钟、阅读 20 页" /></el-form-item></el-form>
      <template #footer><el-button @click="checkinDialog=false">取消</el-button><el-button type="primary" @click="submitCheckin">保存记录</el-button></template>
    </el-dialog>
  </AppFrame>
</template>

<style scoped>
.habit-head{align-items:center}.habit-overview{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:18px 0}.overview-card{background:#fff;border:1px solid #e9edf2;border-radius:10px;padding:17px 19px;display:flex;flex-direction:column;gap:5px}.overview-card>span,.overview-card small{font-size:12px;color:#8995a5}.overview-card strong{font-size:27px;line-height:1.3;color:#30435d;font-weight:650}.overview-card strong i{font-size:14px;color:#98a3b1;font-style:normal;font-weight:500}.habit-insight-grid{display:grid;grid-template-columns:1.15fr 1fr;gap:15px;margin-bottom:16px}.habit-panel{background:#fff;border:1px solid #e9edf2;border-radius:10px;padding:20px;margin-bottom:16px;min-width:0}.panel-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:17px}.panel-title h3{font-size:15px;color:#304158;margin:0}.panel-title p{font-size:12px;color:#929dab;margin:6px 0 0}.panel-title>strong{font-size:24px;color:#58769e}.week-chart{height:142px;display:flex;align-items:flex-end;justify-content:space-around;gap:14px;padding:15px 8px 0}.week-column{height:100%;flex:1;display:flex;align-items:center;flex-direction:column;justify-content:flex-end;gap:6px}.bar-count,.bar-label{font-size:11px;color:#8e9aaa;height:14px}.bar-track{height:90px;width:100%;max-width:34px;border-radius:6px;background:#f1f4f8;display:flex;align-items:flex-end;overflow:hidden}.bar-track i{width:100%;min-height:0;border-radius:6px;background:#9aafca;transition:height .2s}.summary-list{display:flex;flex-direction:column;gap:17px;margin-top:5px}.summary-name{display:flex;justify-content:space-between;gap:10px;margin-bottom:7px;font-size:12px}.summary-name strong{color:#45566c;font-weight:600}.summary-name span{color:#96a1af}.habit-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.habit-card{border:1px solid #edf0f4;border-radius:9px;padding:16px 17px;min-width:0}.habit-card-top{display:flex;align-items:center;gap:10px}.habit-mark{width:34px;height:34px;flex:none;border-radius:9px;background:#edf2f8;color:#607c9f;display:grid;place-items:center;font-weight:650}.habit-title{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}.habit-title strong{font-size:14px;color:#34465d}.habit-title span{font-size:11px;color:#98a2af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.habit-metrics{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0 13px}.habit-metrics>div{display:flex;flex-direction:column;gap:4px;border-right:1px solid #edf0f4;padding-left:12px}.habit-metrics>div:first-child{padding-left:0}.habit-metrics>div:last-child{border:0}.habit-metrics strong{font-size:18px;color:#455f82;font-weight:650}.habit-metrics strong small{font-size:11px;color:#9aa5b2;font-weight:400}.habit-metrics span{font-size:11px;color:#9aa4b1}.habit-progress-line{display:flex;align-items:center;gap:10px}.habit-progress-line :deep(.el-progress){flex:1}.habit-progress-line>span{font-size:11px;color:#8293a9;min-width:32px;text-align:right}.habit-card-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid #f0f2f5;margin-top:13px;padding-top:11px}.habit-card-actions span{font-size:11px}.checked-label{color:#668b7a}.pending-label{color:#a0a9b5}.muted-note{font-size:11px;color:#a0a9b5}.checkin-habit-name{display:flex;justify-content:space-between;align-items:center;color:#43566e;font-size:14px;margin-bottom:18px}.checkin-habit-name span{font-size:12px;color:#9aa4b1}@media(max-width:900px){.habit-overview{grid-template-columns:repeat(2,minmax(0,1fr))}.habit-insight-grid{grid-template-columns:1fr}}@media(max-width:650px){.habit-cards{grid-template-columns:1fr}.habit-panel{padding:15px}.habit-head{align-items:flex-start}.muted-note{display:none}}
</style>
