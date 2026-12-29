<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getJournalEntries, getJournalStats, createJournalEntry, updateJournalEntry, deleteJournalEntry } from '../api/journal'
import AppFrame from '../components/AppFrame.vue'

const entries = ref([])
const stats = ref({ total: 0, study: 0, life: 0, drafts: 0 })
const loading = ref(false)
const keyword = ref('')
const category = ref('全部')
const editorVisible = ref(false)
const saving = ref(false)
const activeEntry = ref(null)
const detailEntry = ref(null)
const form = reactive({ title: '', content: '', category: '学习', mood: '专注', coverUrl: '', tags: '', status: 1 })
const categories = ['全部', '学习', '生活', '工作', '灵感']
const moods = ['专注', '开心', '平静', '疲惫', '充实', '期待']
const filteredEntries = computed(() => entries.value)
const displayDate = (value) => value ? new Date(value).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) : '刚刚'
const excerpt = (content = '') => content.replace(/[#>*_`\-]/g, '').replace(/\s+/g, ' ').slice(0, 150)
const tagList = (tags) => (tags || '').split(',').map(x => x.trim()).filter(Boolean)

async function load() {
  loading.value = true
  try {
    const [list, summary] = await Promise.all([getJournalEntries({ category: category.value, keyword: keyword.value }), getJournalStats()])
    entries.value = Array.isArray(list) ? list : []
    stats.value = summary || stats.value
  } catch (e) { ElMessage.error(e.message || '记录加载失败') }
  finally { loading.value = false }
}
function resetForm() { Object.assign(form, { title: '', content: '', category: '学习', mood: '专注', coverUrl: '', tags: '', status: 1 }) }
function openCreate() { activeEntry.value = null; detailEntry.value = null; resetForm(); editorVisible.value = true }
function openEdit(entry) { activeEntry.value = entry; Object.assign(form, { title: entry.title, content: entry.content, category: entry.category, mood: entry.mood || '平静', coverUrl: entry.coverUrl || '', tags: entry.tags || '', status: entry.status ?? 1 }); detailEntry.value = null; editorVisible.value = true }
async function save(status = 1) {
  if (!form.title.trim() || !form.content.trim()) return ElMessage.warning('请填写标题和正文')
  saving.value = true
  try {
    const payload = { ...form, status }
    if (activeEntry.value) await updateJournalEntry(activeEntry.value.id, payload)
    else await createJournalEntry(payload)
    ElMessage.success(status === 0 ? '草稿已保存' : '记录已发布')
    editorVisible.value = false
    await load()
  } catch (e) { ElMessage.error(e.message || '保存失败') }
  finally { saving.value = false }
}
async function remove(entry) {
  try { await ElMessageBox.confirm('删除后无法恢复，确定删除这篇记录吗？', '删除记录', { type: 'warning' }); await deleteJournalEntry(entry.id); detailEntry.value = null; ElMessage.success('已删除'); await load() } catch (e) { if (e !== 'cancel') ElMessage.error(e.message || '删除失败') }
}
onMounted(load)
</script>

<template>
  <AppFrame>
    <div class="journal-content">
        <section class="journal-hero">
          <div class="hero-text"><div class="eyebrow">YOUR PERSONAL JOURNAL</div><h1>记录生活，也记录<br/><em>正在成为的自己。</em></h1><p>把学习中的收获、生活里的灵感，以及每一个值得记住的瞬间，都好好收藏起来。</p><button class="primary-btn" @click="openCreate">＋ 写一篇记录 <span>↗</span></button></div>
          <div class="hero-visual"><div class="visual-orbit orbit-one"></div><div class="visual-orbit orbit-two"></div><div class="visual-note"><span class="note-date">A NOTE TO SELF · 01</span><strong>今天的微小进步，<br/>也是向前。</strong><span class="note-line"></span><small>Collect moments, find your flow.</small></div><span class="visual-star star-a">✳</span><span class="visual-star star-b">✦</span><span class="visual-dot"></span></div>
        </section>

        <section class="journal-stats">
          <div class="mini-stat"><span class="mini-stat-icon lavender">▤</span><div><b>{{ stats.total }}</b><small>全部记录</small></div></div>
          <div class="mini-stat"><span class="mini-stat-icon peach">✎</span><div><b>{{ stats.study }}</b><small>学习记录</small></div></div>
          <div class="mini-stat"><span class="mini-stat-icon mint">♡</span><div><b>{{ stats.life }}</b><small>生活记录</small></div></div>
          <div class="mini-stat"><span class="mini-stat-icon sand">◷</span><div><b>{{ stats.drafts }}</b><small>未发布草稿</small></div></div>
        </section>

        <section class="entries-section">
          <div class="entries-heading"><div><div class="eyebrow">MEMORY LANE</div><h2>我的记录</h2><p>每一篇记录，都是生活留下的注脚。</p></div><button class="text-create" @click="openCreate">＋ 新建记录</button></div>
          <div class="entry-toolbar"><div class="category-tabs"><button v-for="item in categories" :key="item" :class="{ active: category === item }" @click="category = item; load()">{{ item }}</button></div><label class="search-box"><span>⌕</span><input v-model="keyword" placeholder="搜索标题、正文或标签…" @keyup.enter="load"/><button v-if="keyword" @click="keyword='';load()">×</button></label></div>
          <div v-loading="loading" class="entry-grid">
            <article v-for="entry in filteredEntries" :key="entry.id" class="entry-card" @click="detailEntry = entry">
              <div class="entry-cover" :class="'cover-' + (entry.category === '学习' ? 'study' : entry.category === '生活' ? 'life' : 'idea')" :style="entry.coverUrl ? { backgroundImage: `linear-gradient(180deg, transparent, rgba(0,0,0,.12)), url(${entry.coverUrl})` } : {}">
                <span class="cover-category">{{ entry.category }}</span><span class="cover-symbol">{{ entry.category === '学习' ? '⌘' : entry.category === '生活' ? '☼' : '✳' }}</span>
              </div>
              <div class="entry-body"><div class="entry-meta"><span>{{ displayDate(entry.updatedAt || entry.createdAt) }}</span><span v-if="entry.status === 0" class="draft-pill">草稿</span><span v-else>{{ entry.mood || '记录' }}</span></div><h3>{{ entry.title }}</h3><p>{{ excerpt(entry.content) }}</p><div class="entry-tags"><span v-for="tag in tagList(entry.tags).slice(0,3)" :key="tag"># {{ tag }}</span></div><div class="entry-card-foot"><span>阅读全文</span><span>↗</span></div></div>
            </article>
            <div v-if="!loading && !filteredEntries.length" class="empty-state"><div class="empty-illustration">✎</div><h3>还没有留下记录</h3><p>从今天开始，收藏那些值得记住的瞬间。</p><button class="primary-btn" @click="openCreate">写下第一篇记录 <span>↗</span></button></div>
          </div>
        </section>
        <footer class="journal-footer">LIFEFLOW <span>·</span> A LITTLE RECORD, A LOT OF MEANING.</footer>
      </div>
    <el-dialog v-model="editorVisible" :title="activeEntry ? '编辑记录' : '写下一篇新记录'" width="min(760px, 94vw)" class="journal-dialog" destroy-on-close>
      <div class="editor-form"><el-input v-model="form.title" placeholder="给这篇记录起个标题…" maxlength="160" show-word-limit class="title-input"/><div class="editor-fields"><el-select v-model="form.category" placeholder="选择分类"><el-option v-for="c in categories.slice(1)" :key="c" :label="c" :value="c"/></el-select><el-select v-model="form.mood" placeholder="此刻心情"><el-option v-for="m in moods" :key="m" :label="m" :value="m"/></el-select></div><el-input v-model="form.content" type="textarea" :rows="12" placeholder="写点什么吧…\n\n支持 Markdown 格式：\n# 标题  **加粗**  - 列表"/><div class="editor-fields"><el-input v-model="form.tags" placeholder="标签，用英文逗号分隔，例如：读书,成长"/><el-input v-model="form.coverUrl" placeholder="封面图片 URL（可选）"/></div><div class="editor-hint">建议：记录学习心得、生活片段、读书笔记或突然出现的灵感。</div></div>
      <template #footer><div class="dialog-actions"><el-button @click="editorVisible=false">取消</el-button><el-button @click="save(0)" :loading="saving">保存草稿</el-button><el-button type="primary" @click="save(1)" :loading="saving">发布记录 ↗</el-button></div></template>
    </el-dialog>

    <el-dialog v-model="detailEntry" :title="''" width="min(760px, 94vw)" class="journal-dialog detail-dialog" destroy-on-close>
      <template v-if="detailEntry"><div class="detail-meta">{{ detailEntry.category }} <span>·</span> {{ displayDate(detailEntry.createdAt) }} <span>·</span> {{ detailEntry.mood || '记录' }}</div><h1 class="detail-title">{{ detailEntry.title }}</h1><div class="detail-tags"><span v-for="tag in tagList(detailEntry.tags)" :key="tag"># {{ tag }}</span></div><div class="detail-content">{{ detailEntry.content }}</div><div class="detail-actions"><el-button @click="openEdit(detailEntry)">编辑记录</el-button><el-button type="danger" plain @click="remove(detailEntry)">删除</el-button></div></template>
    </el-dialog>

  </AppFrame>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;600;700&display=swap');
.journal-content{max-width:1220px;margin:0 auto;padding:0 0 24px;color:#242938;font-family:'DM Sans','Noto Sans SC',sans-serif}.journal-hero{min-height:300px;border-radius:17px;background:#eef0ff;position:relative;overflow:hidden;padding:43px 49px;display:flex;align-items:center}.hero-text{position:relative;z-index:2;max-width:530px}.eyebrow{font-size:10px;letter-spacing:1.8px;color:#7883d7;font-weight:700}.hero-text h1{font-size:35px;line-height:1.43;letter-spacing:-1.2px;margin:14px 0 9px;color:#272d43}.hero-text h1 em{font-style:normal;color:#6472d9}.hero-text p{font-size:13px;line-height:1.9;color:#858ca2;max-width:460px;margin:0 0 22px}.primary-btn{border:0;border-radius:8px;background:#5e6fe0;color:white;padding:11px 17px;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 7px 15px #5e6fe02b;transition:.2s}.primary-btn:hover{background:#4f60d1;transform:translateY(-1px)}.primary-btn span{padding-left:12px}.hero-visual{position:absolute;right:6%;top:0;width:390px;height:100%;display:grid;place-items:center}.visual-orbit{position:absolute;border:1px solid #d9ddfa;border-radius:50%;width:300px;height:300px}.orbit-two{width:370px;height:370px;border-color:#e1e4fa}.visual-note{width:218px;height:190px;background:#fff;border-radius:7px;box-shadow:0 22px 55px #5867b329;transform:rotate(5deg);padding:25px 24px;display:flex;flex-direction:column;position:relative;z-index:1}.note-date{font-size:8px;letter-spacing:1.4px;color:#a2a8bb}.visual-note strong{font-size:19px;line-height:1.6;color:#343c59;margin-top:17px}.note-line{height:2px;width:38px;background:#8793ec;margin-top:15px}.visual-note small{font-size:8px;color:#a7adbd;margin-top:12px}.visual-star{position:absolute;color:#8b96e9}.star-a{font-size:27px;right:27px;top:58px}.star-b{font-size:19px;left:29px;bottom:60px}.visual-dot{position:absolute;width:9px;height:9px;border-radius:50%;background:#e9a995;right:57px;bottom:60px}.journal-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:22px 0 43px}.mini-stat{background:#fff;border:1px solid #eef0f4;border-radius:12px;padding:17px 19px;display:flex;align-items:center;gap:13px}.mini-stat-icon{width:37px;height:37px;border-radius:11px;display:grid;place-items:center;font-size:17px}.lavender{background:#eff0ff;color:#727ee0}.peach{background:#fff1e9;color:#e69a70}.mint{background:#e9f7f0;color:#5cb78e}.sand{background:#fbf3e6;color:#c59b59}.mini-stat div{display:flex;flex-direction:column;gap:3px}.mini-stat b{font-size:21px;color:#30364a}.mini-stat small{font-size:10px;color:#9ba1ae}.entries-heading{display:flex;justify-content:space-between;align-items:end}.entries-heading h2{font-size:22px;letter-spacing:-.5px;margin:8px 0 4px}.entries-heading p{font-size:11px;color:#9aa1ae;margin:0}.text-create{border:1px solid #e6e8f0;background:#fff;color:#5d6cda;border-radius:8px;padding:9px 13px;font-size:11px;cursor:pointer}.entry-toolbar{display:flex;justify-content:space-between;align-items:center;margin:24px 0 18px;gap:16px}.category-tabs{display:flex;gap:5px;flex-wrap:wrap}.category-tabs button{border:0;background:transparent;color:#9299a7;font-size:11px;padding:8px 13px;border-radius:7px;cursor:pointer}.category-tabs button.active{background:#eef0ff;color:#5c6cdc;font-weight:600}.search-box{height:35px;width:235px;border:1px solid #e9ebf0;border-radius:8px;background:#fff;display:flex;align-items:center;padding:0 10px;gap:7px;color:#a3a9b5}.search-box input{border:0;outline:0;width:100%;font:inherit;font-size:10px;color:#4c5364}.search-box button{border:0;background:transparent;color:#a0a6b2;cursor:pointer}.entry-grid{min-height:190px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px}.entry-card{border:1px solid #eceef2;border-radius:12px;background:#fff;overflow:hidden;cursor:pointer;transition:.22s;min-width:0}.entry-card:hover{transform:translateY(-3px);box-shadow:0 12px 30px #303b5b12;border-color:#dfe3f5}.entry-cover{height:142px;position:relative;display:flex;align-items:center;justify-content:center;background-size:cover;background-position:center}.cover-study{background:linear-gradient(135deg,#e9eaff,#cfd4f8)}.cover-life{background:linear-gradient(135deg,#f9e8df,#f5d6c7)}.cover-idea{background:linear-gradient(135deg,#e1f1eb,#c9e5da)}.cover-category{position:absolute;left:13px;top:13px;background:#ffffffc9;border-radius:20px;padding:5px 9px;font-size:9px;color:#626c91;backdrop-filter:blur(5px)}.cover-symbol{font-size:55px;color:#ffffffa8;font-weight:400}.entry-body{padding:15px 16px 13px}.entry-meta{display:flex;justify-content:space-between;color:#a0a6b2;font-size:9px}.draft-pill{color:#d69a53}.entry-body h3{font-size:14px;margin:11px 0 7px;color:#343a4c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.entry-body p{font-size:10px;color:#9299a8;line-height:1.8;min-height:36px;margin:0}.entry-tags{display:flex;gap:6px;margin-top:11px;min-height:18px;flex-wrap:wrap}.entry-tags span,.detail-tags span{font-size:9px;color:#7783d5;background:#f1f2ff;padding:4px 7px;border-radius:4px}.entry-card-foot{display:flex;justify-content:space-between;border-top:1px solid #f1f2f5;margin-top:12px;padding-top:10px;color:#8992b8;font-size:9px}.empty-state{grid-column:1/-1;text-align:center;padding:38px 15px;color:#939aaa}.empty-illustration{width:55px;height:55px;background:#eef0ff;border-radius:18px;display:grid;place-items:center;margin:0 auto 12px;color:#7480df;font-size:24px}.empty-state h3{font-size:15px;color:#444b5e;margin:0 0 7px}.empty-state p{font-size:11px;margin:0 0 16px}.journal-footer{text-align:center;color:#b2b7c2;font-size:8px;letter-spacing:1.6px;padding:45px 0 10px}.journal-footer span{padding:0 7px;color:#7582df}.editor-form{display:flex;flex-direction:column;gap:15px}.title-input :deep(input){font-size:20px;font-weight:600;height:48px}.editor-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}.editor-hint{font-size:11px;color:#a0a6b2}.dialog-actions{display:flex;justify-content:flex-end;gap:8px}.detail-meta{font-size:11px;color:#8992a4}.detail-meta span{padding:0 8px;color:#c5cad3}.detail-title{font-size:27px;line-height:1.5;color:#30364a;margin:16px 0}.detail-tags{display:flex;gap:7px;margin-bottom:24px}.detail-content{white-space:pre-wrap;line-height:2;font-size:14px;color:#51596b;min-height:150px;border-top:1px solid #eff0f3;padding-top:22px}.detail-actions{display:flex;justify-content:flex-end;border-top:1px solid #eff0f3;padding-top:18px;margin-top:25px}
@media(max-width:1100px){.journal-content{padding:0 0 24px}.hero-visual{right:-5%;opacity:.65}.entry-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:760px){.journal-content{padding:0}.journal-hero{padding:28px 23px;min-height:310px}.hero-text h1{font-size:27px}.hero-text p{max-width:300px}.hero-visual{right:-100px;opacity:.25}.journal-stats{grid-template-columns:repeat(2,1fr);gap:9px;margin-bottom:32px}.mini-stat{padding:12px}.entry-toolbar{align-items:stretch;flex-direction:column}.search-box{width:100%}.entry-grid{grid-template-columns:1fr}.entry-cover{height:155px}.entries-heading h2{font-size:20px}.editor-fields{grid-template-columns:1fr}}
</style>
