// End-to-end smoke test on a phone-sized viewport using the system Chrome.
// Usage: node e2e/smoke.mjs [baseUrl] [screenshotDir]
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const BASE = process.argv[2] ?? 'http://localhost:4173/'
const OUT = process.argv[3] ?? '/tmp/shots'
fs.mkdirSync(OUT, { recursive: true })
const results = []
const ok = (name, cond, extra = '') => { results.push({ name, pass: !!cond, extra }); console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`) }

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ar', acceptDownloads: true })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Test' : undefined))
let levelUps = 0
await page.addLocatorHandler(page.locator('div[role="dialog"][aria-label="ارتقاء"]'), async (o) => {
  levelUps++
  if (levelUps === 1) await page.screenshot({ path: `${OUT}/09-levelup.png` })
  await o.click()
})
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png`, fullPage: false })
const go = async (hash) => { await page.goto(BASE + '#' + hash); await page.waitForTimeout(700) }

await page.goto(BASE)
await page.waitForSelector('text=NEW HUNTER DETECTED')
ok('first visit opens account creation', (await page.locator('text=إنشاء حساب · SIGN UP').count()) && (await page.locator('input[type="password"]').count()))
await shot('00-signup')
await page.click('text=متابعة بدون حساب')
await page.waitForSelector('text=PLAYER REGISTRATION')
ok('owner name is not prefilled', (await page.locator('input[placeholder="اسمك كما سيظهر لأصدقائك"]').inputValue()) === '')
await page.fill('input[placeholder="اسمك كما سيظهر لأصدقائك"]', 'Test Hunter')
await shot('01-onboarding')
await page.fill('input[placeholder="25"]', '27')
await page.fill('input[placeholder="175"]', '178')
await page.fill('input[placeholder="75"]', '82')
await page.click('text=تفعيل النظام')
await page.waitForSelector('text=WELCOME BACK, HUNTER.', { timeout: 5000 })
await page.waitForTimeout(600)
await shot('02-boot')
await page.click('button[aria-label="متابعة"]')
await page.waitForSelector('text=المهام اليومية')
await page.waitForTimeout(800)
await shot('03-dashboard')
ok('dashboard shows daily quests', await page.locator('text=التدريب البدني').count())

// Training -> auto-completes the training quest
await go('/training')
await page.fill('input[placeholder="Push / جري"]', 'Push')
await page.fill('input[placeholder="التمرين 1"]', 'Bench Press')
await page.fill('input[placeholder="تكرار"]', '8')
await page.fill('input[placeholder="كغ"]', '60')
await page.click('text=حفظ الحصة')
await page.waitForTimeout(800)
await shot('04-training-history')
await go('/quests')
await page.waitForTimeout(1000)
const trainRow = page.locator('li', { hasText: 'التدريب البدني' }).first()
ok('training quest auto-completed from workout log', (await trainRow.textContent()).includes('مكتملة'))
await shot('05-quests')

// TIL
await go('/notes?til=1')
await page.fill('textarea', 'اليوم تعلمت أن العادات الصغيرة تتراكم مع الوقت.')
await page.click('button:has-text("حفظ")')
await page.waitForTimeout(800)

// English: learn 10 words with correct answers
await go('/english?tab=learn')
await page.click('text=أعطني كلمات اليوم')
await page.waitForTimeout(800)
const cards = await page.locator('li:has(span[dir="ltr"].text-lg)').all()
const meaning = {}
for (const c of cards) {
  const w = (await c.locator('span[dir="ltr"].text-lg').textContent()).trim()
  const m = (await c.locator('div.text-sm.text-volt-soft').first().textContent()).trim()
  meaning[w] = m
}
ok('10 study words shown', Object.keys(meaning).length === 10, String(Object.keys(meaning).length))
await shot('06-english-study')
await page.click('text=ابدأ الاختبار')
for (let i = 0; i < 10; i++) {
  const q = (await page.locator('div.text-base.font-bold').textContent()).trim()
  await page.locator('button', { hasText: meaning[q] }).first().click()
  await page.click(i < 9 ? 'button:has-text("التالي")' : 'button:has-text("النتيجة")')
}
await page.waitForTimeout(1500)
await go('/quests')
await page.waitForTimeout(1200)
const vocabRow = page.locator('li', { hasText: 'تعلّم 10 كلمات' }).first()
ok('vocab quest completed after passing quiz', (await vocabRow.textContent()).includes('مكتملة'))
const tilRow = page.locator('li', { hasText: 'What Did I Learn Today?' }).first()
ok('TIL quest completed', (await tilRow.textContent()).includes('مكتملة'))

// Visit every page for runtime errors + screenshots
const pages = ['/status', '/nutrition', '/training', '/english', '/english?tab=grammar', '/english?tab=read', '/english?tab=review', '/english?tab=test', '/library', '/skills', '/notes', '/bosses', '/rewards', '/reports', '/reports?tab=month', '/reports?tab=planner', '/friends', '/settings', '/more']
for (const p of pages) {
  await go(p)
  await page.waitForTimeout(400)
  await shot('p-' + p.replace(/[/?=]/g, '_'))
  ok(`page ${p} renders`, !(await page.locator('text=[SYSTEM ERROR]').count()))
}

// Cardio program: guided timer renders, skip through, save -> progress advances
await go('/training?tab=cardio')
await page.waitForTimeout(500)
ok('cardio plan shows 36 sessions', (await page.locator('button', { hasText: 'د' }).filter({ hasText: /W?\d|جري|مشي|اختبار/ }).count()) >= 30)
await page.click('text=ابدأ الحصة الموجهة')
await page.click('button:has-text("▶ ابدأ")')
await page.waitForTimeout(1300)
const t1 = await page.locator('.text-6xl').textContent()
ok('cardio timer counts down', /^\d+:\d\d$/.test(t1.trim()) && t1.trim() !== '5:00')
await shot('08-cardio-timer')
for (let i = 0; i < 20 && !(await page.locator('text=SESSION COMPLETE').count()); i++) await page.click('button:has-text("تخطي المقطع")')
ok('cardio session reaches complete', await page.locator('text=SESSION COMPLETE').count())
await page.click('button:has-text("سجّل الحصة")')
await page.waitForTimeout(800)
ok('cardio progress advanced to W1S2', await page.locator('text=NEXT SESSION · W1S2').count())
await shot('09-cardio-plan')

// Online guild: project configured -> login / sign-up form (no network needed to render)
await go('/friends')
await page.waitForTimeout(800)
ok('online login form shown', (await page.locator('text=حساب جديد').count()) && (await page.locator('input[type="password"]').count()))

// Library: start the first book, log pages -> reading quest progress
await go('/library')
await page.click('text=مسار السنة (24 كتاباً)')
await page.click('text=Atomic Habits')
await page.click('text=ابدأ هذا الكتاب')
await page.click('text=كتبي')
await page.fill('input[placeholder="صفحات"]', '25')
await page.click('button:has-text("سجّل")')
await page.waitForTimeout(1000)
await go('/quests')
await page.waitForTimeout(1000)
ok('reading quest completed after logging 25 pages', (await page.locator('li', { hasText: 'قراءة الصفحات اليومية' }).first().textContent()).includes('مكتملة'))

// Nutrition: add a food with values + log grams
await go('/nutrition')
await page.click('text=مكتبة الأطعمة')
await page.fill('input[placeholder="اسم الطعام"]', 'Oats')
const nums = page.locator('input[inputmode="decimal"]')
await nums.nth(0).fill('389'); await nums.nth(1).fill('16.9'); await nums.nth(2).fill('66'); await nums.nth(3).fill('6.9')
await page.fill('input[placeholder^="المصدر"]', 'USDA')
await page.click('button:has-text("حفظ")')
await page.waitForTimeout(500)
await page.click('button:text-is("اليوم")')
await page.locator('button:has-text("+ إضافة")').first().click()
await page.screenshot({ path: OUT + '/dbg-modal.png' }); await page.click('div[role="dialog"] button:has-text("Oats")', { timeout: 5000 })
await page.fill('div[role="dialog"] input[inputmode="decimal"]', '80')
await page.locator('div[role="dialog"] button:has-text("إضافة")').last().click()
await page.waitForTimeout(800)
await shot('07-nutrition')
ok('meal logged with scaled kcal (311)', await page.locator('text=311 kcal').count())

// XP + status
await go('/status')
await page.click('text=سجل XP')
await page.waitForTimeout(500)
const xpItems = await page.locator('li:has-text("+")').count()
ok('xp ledger has entries', xpItems >= 4, String(xpItems))

// Backup download
await go('/settings')
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=تنزيل نسخة احتياطية (JSON)')])
const file = await dl.path()
const json = JSON.parse(fs.readFileSync(file, 'utf8'))
ok('backup contains workouts (gym + cardio) and vocab', json.app === 'hunter-system' && json.data.workouts.length === 2 && json.data.workouts.some((w) => w.title.includes('W1S1')) && json.data.vocab.length >= 10)

// Persistence across reload + offline
await page.reload()
await page.waitForTimeout(1500)
ok('data persists after reload', await page.locator('text=LV.').count())
await page.waitForTimeout(1500) // allow SW to install
await ctx.setOffline(true)
await page.goto(BASE + '#/')
await page.waitForTimeout(1500)
ok('app loads offline (service worker)', await page.locator('text=HUNTER').count())
await shot('08-offline')
await ctx.setOffline(false)

ok('level-up overlay appeared', levelUps > 0)
ok('no runtime errors', errors.length === 0, errors.slice(0, 5).join(' | '))
await browser.close()
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2))
const failed = results.filter((r) => !r.pass)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
