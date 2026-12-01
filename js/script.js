import * as THREE from './vendor/three.module.js?v=170'

const KEYFRAMES = [
	{
		t: 0.0,
		name: 'Ранок',
		sky: 0xf2b98d,
		ground: 0x6d8a5e,
		bg: '#fbe9d9',
		surface: '#fffaf3',
		text: '#34281f',
		muted: '#6b5c4d',
		accent: '#e08a3c',
	},
	{
		t: 0.25,
		name: 'День',
		sky: 0x8ecbfa,
		ground: 0x4d7f4e,
		bg: '#eaf2f8',
		surface: '#ffffff',
		text: '#1c2430',
		muted: '#55606e',
		accent: '#2f8fd1',
	},
	{
		t: 0.5,
		name: 'Вечір',
		sky: 0xe07a4f,
		ground: 0x4a4048,
		bg: '#f7e3d6',
		surface: '#fff6ef',
		text: '#34201a',
		muted: '#75594c',
		accent: '#d1592f',
	},
	{
		t: 0.75,
		name: 'Ніч',
		sky: 0x0d1b3e,
		ground: 0x131c30,
		bg: '#131a2b',
		surface: '#1c243a',
		text: '#e7ecf5',
		muted: '#9aa4bd',
		accent: '#7fa8e0',
	},
	{
		t: 1.0,
		name: 'Ранок',
		sky: 0xf2b98d,
		ground: 0x6d8a5e,
		bg: '#fbe9d9',
		surface: '#fffaf3',
		text: '#34281f',
		muted: '#6b5c4d',
		accent: '#e08a3c',
	},
]

function hexToRgb(hex) {
	const n = parseInt(hex.slice(1), 16)
	return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}
function rgbToCss({ r, g, b }) {
	return `rgb(${r | 0}, ${g | 0}, ${b | 0})`
}
const lerp = (a, b, f) => a + (b - a) * f
function lerpRgb(c1, c2, f) {
	return {
		r: lerp(c1.r, c2.r, f),
		g: lerp(c1.g, c2.g, f),
		b: lerp(c1.b, c2.b, f),
	}
}

function sampleKeyframes(t) {
	t = ((t % 1) + 1) % 1
	let a = KEYFRAMES[0]
	let b = KEYFRAMES[KEYFRAMES.length - 1]
	for (let i = 0; i < KEYFRAMES.length - 1; i++) {
		if (t >= KEYFRAMES[i].t && t <= KEYFRAMES[i + 1].t) {
			a = KEYFRAMES[i]
			b = KEYFRAMES[i + 1]
			break
		}
	}
	const span = b.t - a.t || 1
	const f = (t - a.t) / span
	return {
		f,
		a,
		b,
		sky: new THREE.Color(a.sky).lerp(new THREE.Color(b.sky), f),
		ground: new THREE.Color(a.ground).lerp(new THREE.Color(b.ground), f),
		bg: rgbToCss(lerpRgb(hexToRgb(a.bg), hexToRgb(b.bg), f)),
		surface: rgbToCss(lerpRgb(hexToRgb(a.surface), hexToRgb(b.surface), f)),
		text: rgbToCss(lerpRgb(hexToRgb(a.text), hexToRgb(b.text), f)),
		muted: rgbToCss(lerpRgb(hexToRgb(a.muted), hexToRgb(b.muted), f)),
		accent: rgbToCss(lerpRgb(hexToRgb(a.accent), hexToRgb(b.accent), f)),
	}
}

function getPhaseName(t) {
	t = ((t % 1) + 1) % 1
	if (t < 0.125 || t >= 0.875) return 'Ранок'
	if (t < 0.375) return 'День'
	if (t < 0.625) return 'Вечір'
	return 'Ніч'
}

// t=0 → 06:00, t=0.25 → 12:00, t=0.5 → 18:00, t=0.75 → 00:00
function tToClock(t) {
	const mins = Math.round((6 * 60 + t * 24 * 60) % 1440)
	const h = String(Math.floor(mins / 60)).padStart(2, '0')
	const m = String(mins % 60).padStart(2, '0')
	return `${h}:${m}`
}

/* =========================================================
   2. Побудова сцени
========================================================= */
const canvas = document.getElementById('scene')
let renderer = null
let webglOK = true
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
} catch (err) {
	console.warn('WebGL недоступний, працює 2D-режим:', err)
	webglOK = false
}

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x8ecbfa)
scene.fog = new THREE.Fog(0x8ecbfa, 90, 280)

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600)
camera.position.set(0, 10, 46)
camera.lookAt(0, 6, -20)

const sunLight = new THREE.DirectionalLight(0xffffff, 1.1)
scene.add(sunLight)
scene.add(new THREE.AmbientLight(0xffffff, 0.15))
const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3a5f3f, 0.7)
scene.add(hemi)

function glowTexture(inner, outer) {
	const c = document.createElement('canvas')
	c.width = c.height = 128
	const ctx = c.getContext('2d')
	const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
	g.addColorStop(0, inner)
	g.addColorStop(0.35, inner)
	g.addColorStop(1, outer)
	ctx.fillStyle = g
	ctx.fillRect(0, 0, 128, 128)
	const tex = new THREE.CanvasTexture(c)
	tex.colorSpace = THREE.SRGBColorSpace
	return tex
}

const sun = new THREE.Mesh(
	new THREE.SphereGeometry(3, 32, 32),
	new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }),
)
const sunGlow = new THREE.Sprite(
	new THREE.SpriteMaterial({
		map: glowTexture('rgba(255,236,170,1)', 'rgba(255,180,80,0)'),
		transparent: true,
		depthWrite: false,
		fog: false,
	}),
)
sunGlow.scale.setScalar(20)
sun.add(sunGlow)
scene.add(sun)

const moon = new THREE.Mesh(
	new THREE.SphereGeometry(2.2, 32, 32),
	new THREE.MeshBasicMaterial({ color: 0xe6ecf8, fog: false }),
)
const moonGlow = new THREE.Sprite(
	new THREE.SpriteMaterial({
		map: glowTexture('rgba(210,222,245,0.9)', 'rgba(120,150,220,0)'),
		transparent: true,
		opacity: 0.85,
		depthWrite: false,
		fog: false,
	}),
)
moonGlow.scale.setScalar(13)
moon.add(moonGlow)
scene.add(moon)

const groundMat = new THREE.MeshLambertMaterial({ color: 0x4d7f4e })
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), groundMat)
ground.rotation.x = -Math.PI / 2
ground.position.y = -1.2
scene.add(ground)

const hillMat = new THREE.MeshLambertMaterial({ color: 0x3d6a41 })
const hills = []
const hillDefs = [
	{ x: -34, z: -55, r: 26, sy: 0.28 },
	{ x: 6, z: -70, r: 34, sy: 0.32 },
	{ x: 42, z: -52, r: 22, sy: 0.26 },
]
for (const d of hillDefs) {
	const h = new THREE.Mesh(new THREE.SphereGeometry(d.r, 24, 16), hillMat)
	h.scale.y = d.sy
	h.position.set(d.x, -1.5, d.z)
	scene.add(h)
	hills.push(h)
}

const cloudMat = new THREE.MeshBasicMaterial({
	color: 0xffffff,
	transparent: true,
	opacity: 0.9,
	fog: false,
})
const clouds = []
for (let i = 0; i < 5; i++) {
	const g = new THREE.Group()
	const puffs = 3 + Math.floor(Math.random() * 2)
	for (let p = 0; p < puffs; p++) {
		const s = new THREE.Mesh(
			new THREE.SphereGeometry(1.6 + Math.random() * 1.6, 16, 12),
			cloudMat,
		)
		s.position.set(p * 2.4 - puffs, Math.random() * 0.8, Math.random() * 1.2)
		s.scale.y = 0.55
		g.add(s)
	}
	g.position.set(
		-70 + i * 30 + Math.random() * 10,
		20 + Math.random() * 12,
		-45 - Math.random() * 20,
	)
	g.userData.speed = 0.4 + Math.random() * 0.6
	scene.add(g)
	clouds.push(g)
}

const STAR_COUNT = 320
const starPositions = new Float32Array(STAR_COUNT * 3)
for (let i = 0; i < STAR_COUNT; i++) {
	const radius = 150 + Math.random() * 70
	const theta = Math.random() * Math.PI * 2
	const phi = Math.random() * Math.PI * 0.48
	starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
	starPositions[i * 3 + 1] = radius * Math.cos(phi) + 4
	starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 40
}
const starGeo = new THREE.BufferGeometry()
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
const starMat = new THREE.PointsMaterial({
	size: 1.6,
	sizeAttenuation: false,
	color: 0xffffff,
	transparent: true,
	opacity: 0,
	depthWrite: false,
	fog: false,
})
scene.add(new THREE.Points(starGeo, starMat))

const reduceMotion = window.matchMedia(
	'(prefers-reduced-motion: reduce)',
).matches
function readStored() {
	try {
		return {
			mode: localStorage.getItem('doba-mode'),
			t: parseFloat(localStorage.getItem('doba-t') ?? ''),
			speed: parseInt(localStorage.getItem('doba-speed') ?? '', 10),
		}
	} catch {
		return { mode: null, t: NaN, speed: NaN }
	}
}
const stored = readStored()

const state = {
	t: Number.isFinite(stored.t) ? Math.min(0.999, Math.max(0, stored.t)) : 0.25,
	mode:
		stored.mode === 'day' || stored.mode === 'night' || stored.mode === 'manual'
			? stored.mode
			: 'auto',
	cycleSeconds:
		Number.isFinite(stored.speed) && stored.speed > 0 ? stored.speed : 60,
}
if (reduceMotion && !stored.mode) state.mode = 'manual'
if (reduceMotion && !stored.speed) state.cycleSeconds = 120

const ORBIT_RADIUS = 60
const slider = document.getElementById('time-slider')
const buttons = document.querySelectorAll('.theme-toggle button')
const playBtn = document.getElementById('play-btn')
const speedSelect = document.getElementById('speed-select')
const clockEl = document.getElementById('clock')
const phaseEl = document.getElementById('phase-name')
const timeLabel = document.getElementById('time-label')
const phaseDot = document.getElementById('phase-dot')
const metaTheme = document.getElementById('meta-theme')

if (speedSelect) {
	const allowed = new Set([...speedSelect.options].map(o => o.value))
	if (!allowed.has(String(state.cycleSeconds))) state.cycleSeconds = 60
	speedSelect.value = String(state.cycleSeconds)
}

function setActiveButton(mode) {
	buttons.forEach(btn => {
		const on = btn.dataset.mode === mode
		btn.classList.toggle('active', on)
		if (on) btn.setAttribute('aria-pressed', 'true')
		else btn.removeAttribute('aria-pressed')
	})
}

function syncSlider() {
	if (slider) slider.value = String(Math.round(state.t * 1000))
}

function syncPlayBtn() {
	if (!playBtn) return
	const playing = state.mode === 'auto'
	playBtn.textContent = playing ? '⏸' : '▶'
	playBtn.setAttribute('aria-pressed', String(playing))
	playBtn.setAttribute(
		'aria-label',
		playing ? 'Призупинити автоматичний цикл' : 'Запустити автоматичний цикл',
	)
}

function persist() {
	try {
		localStorage.setItem('doba-mode', state.mode)
		localStorage.setItem('doba-t', String(state.t))
		localStorage.setItem('doba-speed', String(state.cycleSeconds))
	} catch {
		/* приватний режим — ігноруємо */
	}
}

function updateScene(nowMs) {
	const sample = sampleKeyframes(state.t)
	const angle = state.t * Math.PI * 2
	const sunHeight = Math.sin(angle)

	if (!renderer || !webglOK) {
		paintFallback2D(sample, angle, sunHeight)
		updatePalette(sample)
		return
	}

	sun.position.set(
		Math.cos(angle) * ORBIT_RADIUS,
		sunHeight * ORBIT_RADIUS * 0.45 + 6,
		-30,
	)
	moon.position.set(
		-Math.cos(angle) * ORBIT_RADIUS,
		-sunHeight * ORBIT_RADIUS * 0.45 + 6,
		-30,
	)

	sun.visible = sun.position.y > -4
	moon.visible = moon.position.y > -4
	sunGlow.material.opacity = THREE.MathUtils.clamp(
		(sun.position.y + 4) / 8,
		0,
		1,
	)
	moonGlow.material.opacity =
		0.85 * THREE.MathUtils.clamp((moon.position.y + 4) / 8, 0, 1)

	scene.background.copy(sample.sky)
	scene.fog.color.copy(sample.sky)
	groundMat.color.copy(sample.ground)
	hillMat.color.copy(sample.ground).multiplyScalar(0.78)

	const dayFactor = THREE.MathUtils.clamp(sunHeight * 1.6, 0, 1)
	sunLight.position.copy(sun.position)
	sunLight.intensity = 0.08 + dayFactor * 1.15
	sunLight.color.setHex(sunHeight > -0.1 ? 0xfff2d8 : 0x9fb4dd)
	hemi.intensity = 0.28 + dayFactor * 0.55
	hemi.color.copy(sample.sky)

	const twinkle = 0.82 + 0.18 * Math.sin((nowMs || 0) / 900)
	cloudMat.opacity = 0.12 + dayFactor * 0.78
	for (const c of clouds) {
		c.position.x += c.userData.speed * 0.008
		if (c.position.x > 85) c.position.x = -85
	}

	const nightFactor = THREE.MathUtils.clamp(-sunHeight * 1.5, 0, 1)
	starMat.opacity = nightFactor * twinkle

	updatePalette(sample)
}

function updatePalette(sample) {
	const root = document.documentElement.style
	root.setProperty('--bg', sample.bg)
	root.setProperty('--surface', sample.surface)
	root.setProperty('--text', sample.text)
	root.setProperty('--text-muted', sample.muted)
	root.setProperty('--accent', sample.accent)
	if (metaTheme) metaTheme.setAttribute('content', sample.bg)

	const phase = getPhaseName(state.t)
	const clock = tToClock(state.t)
	if (clockEl) clockEl.textContent = clock
	if (phaseEl) phaseEl.textContent = phase
	if (timeLabel) timeLabel.textContent = `${phase} · ${clock}`
	if (phaseDot) phaseDot.style.background = sample.accent
	if (slider) slider.setAttribute('aria-valuetext', `${phase}, ${clock}`)
}

let fallbackCtx = null
function paintFallback2D(sample, angle, sunHeight) {
	try {
		if (!fallbackCtx) fallbackCtx = canvas.getContext('2d')
		if (!fallbackCtx) return
		const w = (canvas.width = canvas.clientWidth || 800)
		const h = (canvas.height = canvas.clientHeight || 500)
		const skyCss = `#${sample.sky.getHexString()}`
		const gndCss = `#${sample.ground.getHexString()}`
		const g = fallbackCtx.createLinearGradient(0, 0, 0, h)
		g.addColorStop(0, skyCss)
		g.addColorStop(0.72, skyCss)
		g.addColorStop(0.72, gndCss)
		g.addColorStop(1, gndCss)
		fallbackCtx.fillStyle = g
		fallbackCtx.fillRect(0, 0, w, h)

		const sx = w * (0.12 + 0.76 * (0.5 + Math.cos(angle) / 2))
		const sy = h * (0.68 - sunHeight * 0.5)
		const drawOrb = (x, y, r, color, glow) => {
			if (y > h * 0.74) return
			const rg = fallbackCtx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4)
			rg.addColorStop(0, color)
			rg.addColorStop(1, glow)
			fallbackCtx.fillStyle = rg
			fallbackCtx.beginPath()
			fallbackCtx.arc(x, y, r * 2.4, 0, Math.PI * 2)
			fallbackCtx.fill()
			fallbackCtx.fillStyle = color
			fallbackCtx.beginPath()
			fallbackCtx.arc(x, y, r, 0, Math.PI * 2)
			fallbackCtx.fill()
		}
		drawOrb(sx, sy, 26, '#ffedb0', 'rgba(255,190,90,0)')
		drawOrb(
			w - sx,
			h * 0.68 + sunHeight * 0.5 * h * 0.5,
			18,
			'#e6ecf8',
			'rgba(140,170,230,0)',
		)

		const night = Math.min(1, Math.max(0, -sunHeight * 1.5))
		if (night > 0.05) {
			fallbackCtx.fillStyle = `rgba(255,255,255,${(night * 0.9).toFixed(2)})`
			for (let i = 0; i < 90; i++) {
				const px = (i * 97.3) % w
				const py = (i * 57.7) % (h * 0.6)
				fallbackCtx.fillRect(px, py, 2, 2)
			}
		}
	} catch {}
}

function resize() {
	if (!renderer || !canvas.parentElement) return
	const rect = canvas.parentElement.getBoundingClientRect()
	const w = Math.max(1, Math.round(rect.width))
	const h = Math.max(1, Math.round(rect.height))
	renderer.setSize(w, h, false)
	camera.aspect = w / h
	camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
if ('ResizeObserver' in window)
	new ResizeObserver(resize).observe(canvas.parentElement)
resize()

let heroVisible = true
let lastTime = performance.now()
new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(
	canvas.parentElement,
)

function animate(now) {
	const dt = Math.min((now - lastTime) / 1000, 0.05)
	lastTime = now

	if (state.mode === 'auto' && heroVisible && !document.hidden) {
		state.t = (state.t + dt / state.cycleSeconds) % 1
		syncSlider()
	}

	if (heroVisible && !document.hidden) {
		updateScene(now)
		if (renderer && webglOK) {
			try {
				renderer.render(scene, camera)
			} catch (err) {
				webglOK = false
				console.warn('Помилка рендеру, 2D-режим:', err)
			}
		}
	}
	requestAnimationFrame(animate)
}

function setMode(mode, t) {
	state.mode = mode
	if (typeof t === 'number') state.t = t
	setActiveButton(mode === 'manual' ? null : mode)
	syncSlider()
	syncPlayBtn()
	updateScene(performance.now())
	persist()
}

buttons.forEach(btn => {
	btn.addEventListener('click', () => {
		const mode = btn.dataset.mode
		if (mode === 'day') setMode('day', 0.25)
		else if (mode === 'night') setMode('night', 0.75)
		else setMode('auto')
	})
})

if (slider) {
	slider.addEventListener('input', () => {
		state.mode = 'manual'
		state.t = Number(slider.value) / 1000
		setActiveButton(null)
		syncPlayBtn()
		updateScene(performance.now())
		persist()
	})
}

if (playBtn) {
	playBtn.addEventListener('click', () => {
		if (state.mode === 'auto') setMode('manual')
		else setMode('auto')
	})
}

if (speedSelect) {
	speedSelect.addEventListener('change', () => {
		state.cycleSeconds = Number(speedSelect.value) || 60
		persist()
	})
}

setActiveButton(state.mode === 'manual' ? null : state.mode)
syncSlider()
syncPlayBtn()
updateScene(performance.now())
requestAnimationFrame(animate)

const burger = document.querySelector('.nav-burger')
const nav = document.getElementById('site-nav')
if (burger && nav) {
	burger.addEventListener('click', () => {
		const open = nav.classList.toggle('open')
		burger.setAttribute('aria-expanded', String(open))
		burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню')
	})
	nav.addEventListener('click', e => {
		if (e.target.closest('a')) {
			nav.classList.remove('open')
			burger.setAttribute('aria-expanded', 'false')
		}
	})
}

const navLinks = [...document.querySelectorAll('.site-nav a')]
const sections = navLinks
	.map(a => document.querySelector(a.getAttribute('href')))
	.filter(Boolean)
if ('IntersectionObserver' in window && sections.length) {
	const obs = new IntersectionObserver(
		entries => {
			for (const e of entries) {
				if (!e.isIntersecting) continue
				navLinks.forEach(a =>
					a.classList.toggle(
						'active',
						a.getAttribute('href') === `#${e.target.id}`,
					),
				)
			}
		},
		{ rootMargin: '-45% 0px -50% 0px' },
	)
	sections.forEach(s => obs.observe(s))
}

const revealEls = document.querySelectorAll('.reveal')
if ('IntersectionObserver' in window) {
	const rObs = new IntersectionObserver(
		entries =>
			entries.forEach(e => {
				if (e.isIntersecting) {
					e.target.classList.add('visible')
					rObs.unobserve(e.target)
				}
			}),
		{ threshold: 0.08, rootMargin: '0px 0px -5% 0px' },
	)
	revealEls.forEach(el => rObs.observe(el))
} else {
	revealEls.forEach(el => el.classList.add('visible'))
}
window.__dobaReady = true

const dialog = document.getElementById('lightbox')
const dialogImg = document.getElementById('lightbox-img')
const dialogTitle = document.getElementById('lightbox-title')
document.querySelectorAll('.card-zoom').forEach(btn => {
	btn.addEventListener('click', () => {
		if (!dialog || !dialogImg) return
		dialogImg.src = btn.dataset.full
		dialogImg.alt = `Збільшене зображення: ${btn.dataset.title}`
		if (dialogTitle) dialogTitle.textContent = btn.dataset.title
		if (typeof dialog.showModal === 'function') dialog.showModal()
	})
})
if (dialog) {
	dialog.addEventListener('click', e => {
		if (e.target === dialog) dialog.close()
	})
}

const toTop = document.getElementById('to-top')
window.addEventListener(
	'scroll',
	() => {
		if (toTop) toTop.hidden = window.scrollY < 600
	},
	{ passive: true },
)
if (toTop)
	toTop.addEventListener('click', () =>
		window.scrollTo({ top: 0, behavior: 'smooth' }),
	)

const yearEl = document.getElementById('year')
if (yearEl) yearEl.textContent = String(new Date().getFullYear())
