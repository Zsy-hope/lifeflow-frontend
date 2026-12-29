<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import AppFrame from '../components/AppFrame.vue'
import { getSchedules } from '../api/schedules'

const rows = ref([])
const view = ref('week')
const cursor = ref(new Date())
const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const pad = n => String(n).padStart(2, '0')
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`
const dateOf = value => value instanceof Date ? new Date(value.getFullYear(), value.getMonth(), value.getDate()) : new Date(value)
const startOfWeek = d => { const x=dateOf(d); x.setDate(x.getDate()-(x.getDay()+6)%7); return x }
const weekDays = computed(() => Array.from({length:7},(_,i)=>{const d=startOfWeek(cursor.value);d.setDate(d.getDate()+i);return d}))
const selectedDay = computed(() => dateOf(cursor.value))
const monthDays = computed(() => { const first=new Date(cursor.value.getFullYear(),cursor.value.getMonth(),1);const start=startOfWeek(first);return Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d}) })
const sortedRows = computed(() => [...rows.value].sort((a,b)=>new Date(a.startTime)-new Date(b.startTime)))
function itemsFor(d){const k=keyOf(d);return sortedRows.value.filter(x=>keyOf(new Date(x.startTime))===k)}
function time(v){return new Date(v).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}
const heading = computed(()=> view.value==='month' ? `${cursor.value.getFullYear()}年${cursor.value.getMonth()+1}月` : view.value==='day' ? `${keyOf(selectedDay.value)} · ${weekdays[(selectedDay.value.getDay()+6)%7]}` : `${keyOf(weekDays.value[0])} — ${keyOf(weekDays.value[6])}`)
function move(step){const d=new Date(cursor.value);if(view.value==='month')d.setMonth(d.getMonth()+step);else if(view.value==='day')d.setDate(d.getDate()+step);else d.setDate(d.getDate()+step*7);cursor.value=d}
function today(){cursor.value=new Date()}
async function load(){try{const s=await getSchedules();rows.value=Array.isArray(s)?s:(s?.data||[])}catch(e){ElMessage.error(e.message||'加载日程失败')}}
function sameMonth(d){return d.getMonth()===cursor.value.getMonth()}
onMounted(load)
</script>

<template>
<AppFrame>
  <div class="lf-page-head"><div><h1>日程安排</h1><p>这里只展示已安排的任务与个人日程，不提供编辑或新增操作；任务时间请在智能规划中安排。</p></div></div>
  <section class="calendar-panel">
    <div class="calendar-toolbar">
      <div class="calendar-nav"><el-button plain @click="move(-1)">‹</el-button><el-button plain @click="today">今天</el-button><el-button plain @click="move(1)">›</el-button><strong>{{ heading }}</strong></div>
      <el-radio-group v-model="view" size="default"><el-radio-button value="day">日视图</el-radio-button><el-radio-button value="week">周视图</el-radio-button><el-radio-button value="month">月视图</el-radio-button></el-radio-group>
    </div>
    <div v-if="view==='day'" class="day-agenda">
      <div class="agenda-summary"><div><strong>{{ itemsFor(selectedDay).length }}</strong><span>项日程</span></div></div>
      <div v-for="item in itemsFor(selectedDay)" :key="item.id" class="agenda-row">
        <div class="agenda-time"><b>{{time(item.startTime)}}</b><span>{{time(item.endTime)}}</span></div>
        <div class="agenda-event"><strong>{{item.title}}</strong><el-tag v-if="item.sourceType === 'AI_CONFIRMED'" size="small" effect="plain" class="source-tag">智能规划已确认</el-tag><p>{{item.description || (item.taskId ? `关联任务 #${item.taskId}` : '暂无描述')}}</p></div>
      </div>
      <el-empty v-if="!itemsFor(selectedDay).length" description="这一天暂无日程安排" />
    </div>
    <div v-else-if="view==='week'" class="week-grid">
      <div v-for="(day,i) in weekDays" :key="keyOf(day)" class="day-column" :class="{'is-today':keyOf(day)===keyOf(new Date())}">
        <div class="day-heading"><span>{{weekdays[i]}}</span><b>{{day.getMonth()+1}}/{{day.getDate()}}</b></div>
        
        
        <div v-for="item in itemsFor(day)" :key="item.id" class="event-card">
          <div class="event-time">{{time(item.startTime)}} – {{time(item.endTime)}}</div><b>{{item.title}}</b><el-tag v-if="item.sourceType === 'AI_CONFIRMED'" size="small" effect="plain">智能规划已确认</el-tag><small v-if="item.taskId">关联任务 #{{item.taskId}}</small>
          
        </div>
        <div v-if="!itemsFor(day).length" class="empty-day">暂无安排</div>
      </div>
    </div>
    <div v-else class="month-grid">
      <div v-for="w in weekdays" :key="w" class="month-weekday">{{w}}</div>
      <div v-for="day in monthDays" :key="keyOf(day)" class="month-cell" :class="{'outside-month':!sameMonth(day),'is-today':keyOf(day)===keyOf(new Date())}">
        <div class="month-date"><b>{{day.getDate()}}</b></div>
        <div v-for="item in itemsFor(day).slice(0,3)" :key="item.id" class="month-event"><span>{{time(item.startTime)}}</span>{{item.title}}</div>
        <div v-if="itemsFor(day).length>3" class="more-events">另有 {{itemsFor(day).length-3}} 项</div>
      </div>
    </div>
    <div class="calendar-legend"><span class="legend-dot"></span> 日程安排 <span class="legend-tip">已安排内容会被后续自动规划避让。此页面仅供查看，不提供新增、编辑或删除操作。</span></div>
  </section>

</AppFrame>
</template>

<style scoped>
.calendar-panel{background:#fff;border:1px solid #e8ebef;border-radius:12px;padding:20px;min-height:560px}.calendar-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}.calendar-nav{display:flex;align-items:center;gap:8px}.calendar-nav strong{margin-left:12px;font-size:17px;color:#263445}.day-agenda{min-height:440px;border:1px solid #e8edf2;border-radius:9px;padding:16px}.agenda-summary{display:flex;justify-content:space-between;align-items:center;padding-bottom:14px;border-bottom:1px solid #edf0f3}.agenda-summary>div{display:flex;align-items:baseline;gap:7px;color:#8b96a3;font-size:13px}.agenda-summary strong{font-size:24px;color:#344457}.agenda-row{display:grid;grid-template-columns:90px minmax(0,1fr);gap:14px;padding:15px 0;border-bottom:1px solid #f0f2f5}.agenda-time{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#53647a}.agenda-time span{color:#9aa4b2}.agenda-event{border-left:3px solid #6c9fce;background:#f5f9fd;border-radius:5px;padding:12px 14px}.agenda-event strong{font-size:14px;color:#33465a}.agenda-event p{font-size:12px;color:#8794a4;margin:6px 0}.week-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid #e8edf2;border-radius:9px;overflow:hidden}.day-column{min-height:440px;padding:10px;border-right:1px solid #e8edf2;background:#fff}.day-column:last-child{border-right:0}.day-column.is-today,.month-cell.is-today{background:#f5f9fd}.day-heading{display:flex;flex-direction:column;gap:5px;padding:5px 3px 12px;border-bottom:1px solid #edf0f3}.day-heading span{font-size:12px;color:#8b96a3}.day-heading b{font-size:20px;color:#344457}.is-today .day-heading b{color:#438fda}.event-card{position:relative;background:#edf5fc;border-left:3px solid #6c9fce;border-radius:5px;padding:9px 8px;margin:5px 0 9px;overflow:hidden}.event-card b{display:block;font-size:12px;color:#33465a;line-height:1.5;overflow-wrap:anywhere}.event-time,.event-card small{display:block;font-size:11px;color:#718399;margin-bottom:4px}.month-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid #e8edf2;border-left:1px solid #e8edf2}.month-weekday{text-align:center;padding:12px 4px;color:#7c8998;font-size:13px;background:#f8fafc;border-right:1px solid #e8edf2}.month-cell{min-height:112px;padding:7px;border-right:1px solid #e8edf2;border-bottom:1px solid #e8edf2;overflow:hidden}.month-cell.outside-month{background:#fafbfc}.month-cell.outside-month .month-date{color:#b6bec8}.month-date{display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;color:#45566a}.month-event{display:block;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;border:0;border-radius:3px;background:#edf5fc;color:#466887;padding:3px 5px;margin:3px 0;font-size:11px;cursor:default}.month-event span{font-weight:600;margin-right:4px}.more-events{font-size:11px;color:#8795a5;padding:2px 4px}.empty-day{font-size:11px;color:#c0c7d0;padding:8px 2px}.calendar-legend{display:flex;align-items:center;gap:7px;padding-top:15px;font-size:12px;color:#778596}.legend-dot{width:8px;height:8px;border-radius:50%;background:#6c9fce}.legend-tip{margin-left:10px;color:#a0a9b4}@media(max-width:900px){.week-grid{overflow-x:auto;grid-template-columns:repeat(7,minmax(125px,1fr))}.calendar-panel{padding:12px}.calendar-toolbar{align-items:flex-start;flex-direction:column}.month-cell{min-height:85px;padding:4px}.month-event{font-size:10px}.legend-tip{display:none}}
</style>
