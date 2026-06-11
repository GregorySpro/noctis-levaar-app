'use strict'

// ── Supabase config (chargée depuis config.js) ─────────────────────────────
const SUPA_URL = window.NL_CONFIG.supaUrl
const SUPA_KEY = window.NL_CONFIG.supaKey

// ── Clock ──────────────────────────────────────────────────────────────────
const elHH = document.getElementById('clock-hh')
const elMM = document.getElementById('clock-mm')
const elSS = document.getElementById('clock-ss')

function pad(n) { return String(n).padStart(2, '0') }

function updateClock() {
  const now = new Date()
  elHH.textContent = pad(now.getHours())
  elMM.textContent = pad(now.getMinutes())
  elSS.textContent = pad(now.getSeconds())
}

updateClock()
setInterval(updateClock, 1000)

// ── Auth ───────────────────────────────────────────────────────────────────
const input      = document.getElementById('code-input')
const authBtn    = document.getElementById('auth-btn')
const statusMsg  = document.getElementById('status-msg')
const mainScr    = document.getElementById('main-screen')
const successScr = document.getElementById('success-screen')
const journalScr = document.getElementById('journal-screen')

function getCorrectCode() {
  return String(new Date().getHours() * 4 * 17)
}

function authenticate() {
  const entered = input.value.trim()
  if (!entered) return

  if (entered === getCorrectCode()) {
    statusMsg.textContent = 'Code valide.'
    statusMsg.className = 'success'
    authBtn.disabled = true
    input.disabled = true

    setTimeout(() => {
      mainScr.classList.add('hidden')
      successScr.classList.remove('hidden')
      setTimeout(() => {
        successScr.classList.add('hidden')
        journalScr.classList.remove('hidden')
        document.body.classList.add('journal-open')
        loadJournal()
      }, 1800)
    }, 800)
  } else {
    statusMsg.textContent = "Code d'accès invalide."
    statusMsg.className = ''
    input.value = ''
    input.classList.add('error')
    setTimeout(() => input.classList.remove('error'), 450)
    input.focus()
  }
}

authBtn.addEventListener('click', authenticate)
input.addEventListener('keydown', e => { if (e.key === 'Enter') authenticate() })
input.addEventListener('input', () => { statusMsg.textContent = '' })

// ── Journal — données ──────────────────────────────────────────────────────
let journalData = []

async function loadJournal() {
  const loadingEl = document.getElementById('journal-loading')
  const errorEl   = document.getElementById('journal-error')
  const listEl    = document.getElementById('journal-list')

  try {
    const res = await fetch(
      `${SUPA_URL}/rest/v1/journal_entries?select=id,date,title,content&order=date.desc`,
      {
        headers: {
          'apikey':        SUPA_KEY,
          'Authorization': `Bearer ${SUPA_KEY}`,
        },
      }
    )

    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    journalData = await res.json()
    loadingEl.classList.add('hidden')

    if (!journalData.length) {
      listEl.innerHTML = '<li class="journal-empty">Aucune entrée archivée.</li>'
      return
    }

    journalData.forEach((entry, i) => {
      const li      = document.createElement('li')
      li.className  = 'journal-list-item'
      const index   = String(i + 1).padStart(3, '0')
      const dateStr = formatDate(entry.date)
      const titleStr = entry.title ? escHtml(entry.title) : '<em>sans titre</em>'

      li.innerHTML = `
        <span class="list-index">${index}</span>
        <div class="list-info">
          <span class="list-date">${dateStr}</span>
          <span class="list-title">${titleStr}</span>
        </div>
        <span class="list-arrow">›</span>
      `

      li.addEventListener('click', () => showDetail(entry))
      listEl.appendChild(li)
    })

  } catch (err) {
    loadingEl.classList.add('hidden')
    errorEl.classList.remove('hidden')
    console.error('Journal fetch error:', err)
  }
}

// ── Journal — navigation ───────────────────────────────────────────────────
function showDetail(entry) {
  const listPanel   = document.getElementById('journal-list-panel')
  const detailPanel = document.getElementById('journal-detail-panel')

  document.getElementById('detail-date').textContent = formatDate(entry.date)

  const titleEl = document.getElementById('detail-title')
  if (entry.title) {
    titleEl.textContent = entry.title
    titleEl.style.display = ''
  } else {
    titleEl.style.display = 'none'
  }

  document.getElementById('detail-content').innerHTML =
    escHtml(entry.content).replace(/\n/g, '<br>')

  listPanel.classList.add('panel-exit-left')

  setTimeout(() => {
    listPanel.classList.add('hidden')
    listPanel.classList.remove('panel-exit-left')
    detailPanel.classList.remove('hidden')
    detailPanel.classList.add('panel-enter-right')
    setTimeout(() => detailPanel.classList.remove('panel-enter-right'), 300)
    window.scrollTo(0, 0)
  }, 240)
}

function showList() {
  const listPanel   = document.getElementById('journal-list-panel')
  const detailPanel = document.getElementById('journal-detail-panel')

  detailPanel.classList.add('panel-exit-right')

  setTimeout(() => {
    detailPanel.classList.add('hidden')
    detailPanel.classList.remove('panel-exit-right')
    listPanel.classList.remove('hidden')
    listPanel.classList.add('panel-enter-left')
    setTimeout(() => listPanel.classList.remove('panel-enter-left'), 300)
    window.scrollTo(0, 0)
  }, 240)
}

document.getElementById('journal-back-btn').addEventListener('click', showList)

// ── Helpers ────────────────────────────────────────────────────────────────
function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
