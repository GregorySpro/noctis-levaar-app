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
      // Courte pause "ACCESS GRANTED" puis chargement du journal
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

// ── Journal ────────────────────────────────────────────────────────────────
async function loadJournal() {
  const loadingEl = document.getElementById('journal-loading')
  const errorEl   = document.getElementById('journal-error')
  const entriesEl = document.getElementById('journal-entries')

  try {
    const res = await fetch(
      `${SUPA_URL}/rest/v1/journal_entries?select=*&order=date.desc`,
      {
        headers: {
          'apikey':        SUPA_KEY,
          'Authorization': `Bearer ${SUPA_KEY}`,
        },
      }
    )

    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const entries = await res.json()
    loadingEl.classList.add('hidden')

    if (!entries.length) {
      entriesEl.innerHTML = '<p class="journal-empty">Aucune entrée archivée.</p>'
      return
    }

    entries.forEach((entry, i) => {
      const div = document.createElement('div')
      div.className = 'journal-entry'
      div.style.animationDelay = `${i * 0.08}s`

      const dateStr = formatDate(entry.date)

      div.innerHTML = `
        <div class="entry-meta">
          <span class="entry-date">${dateStr}</span>
          ${entry.title ? `<span class="entry-title">${escHtml(entry.title)}</span>` : ''}
        </div>
        <div class="entry-content">${escHtml(entry.content).replace(/\n/g, '<br>')}</div>
      `
      entriesEl.appendChild(div)
    })

  } catch (err) {
    loadingEl.classList.add('hidden')
    errorEl.classList.remove('hidden')
    console.error('Journal fetch error:', err)
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────
function formatDate(isoDate) {
  // isoDate : "2026-06-14"  →  "14/06/2026"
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
