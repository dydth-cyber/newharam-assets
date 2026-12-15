// 소리: 효과음(Kenney CC0, earshot) + 배경 음악(새로 작곡한 곡 + CC0 곡) + 장소 환경음(CC0 현장 녹음)
import { ASSET_BASE } from './engine.js';

const S = (() => { try { return JSON.parse(localStorage.getItem('nh-audio') || '{}'); } catch { return {}; } })();
S.bgm ??= 0.5; S.sfx ??= 0.7;
const saveS = () => { try { localStorage.setItem('nh-audio', JSON.stringify(S)); } catch {} };
export const audioSettings = S;

let ctx = null, sfxGain = null;
const buffers = new Map(), loading = new Map();
const SFX_FILES = ['tick', 'ok', 'good', 'bad', 'choice', 'up', 'down', 'whoosh', 'glitch', 'open', 'title', 'win', 'door', 'impact', 'spark', 'step_c1', 'step_c2', 'step_c3', 'step_c4', 'step_g1', 'step_g2', 'step_g3', 'step_g4', 'thunder', 'splash', 'gate', 'servo', 'keypad', 'alarm', 'rescue', 'warn', 'coin', 'lose'];
const VOL = { tick: 0.25, whoosh: 0.35, step_c1: 0.35, step_c2: 0.35, step_c3: 0.35, step_c4: 0.35, step_g1: 0.3, step_g2: 0.3, step_g3: 0.3, step_g4: 0.3, title: 0.6, glitch: 0.6, thunder: 0.8, splash: 0.5, gate: 0.6, servo: 0.5, keypad: 0.5, alarm: 0.5, rescue: 0.7, warn: 0.5 };

function ensureCtx() {
  if (ctx) return ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); sfxGain = ctx.createGain(); sfxGain.gain.value = S.sfx; sfxGain.connect(ctx.destination); } catch { ctx = null; }
  return ctx;
}
function load(name) {
  if (buffers.has(name) || loading.has(name) || !ensureCtx()) return;
  loading.set(name, fetch(`${ASSET_BASE}audio/sfx/${name}.ogg`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => { buffers.set(name, buf); }).catch(() => {}));
}
// 사용자가 처음 화면을 누를 때 소리를 켬 (브라우저 규칙)
export function unlockAudio() {
  if (!ensureCtx()) return;
  if (ctx.state === 'suspended') ctx.resume();
  SFX_FILES.forEach(load);
  if (pendingMusic) { const m = pendingMusic; pendingMusic = null; playMusic(m); }
}
addEventListener('pointerdown', unlockAudio, { passive: true }); addEventListener('keydown', unlockAudio);

let lastTick = 0;
export function playSfx(name, { vol = 1, rate = 1 } = {}) {
  if (!ensureCtx() || S.sfx <= 0) return false;
  if (name === 'tick') { const now = performance.now(); if (now - lastTick < 55) return true; lastTick = now; }
  const buf = buffers.get(name); if (!buf) { load(name); return false; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
  const g = ctx.createGain(); g.gain.value = (VOL[name] ?? 0.55) * vol; src.connect(g); g.connect(sfxGain); src.start();
  return true;
}
let stepK = 0;
export function footstep(surface = 'c') { stepK = (stepK + 1 + (Math.random() * 2 | 0)) % 4; playSfx(`step_${surface === 'grass' ? 'g' : 'c'}${stepK + 1}`, { vol: 0.8 }); }

/* ---------- 배경 음악 (두 곡을 겹쳐 부드럽게 바꿈) ---------- */
export const TRACKS = { photo_o8: 'And Just Like That (Bryan Teoh, CC0)', speech_o8: 'moments (awdawdawdwda, CC0)', promise_o8: 'Faraway (obscure music, CC0)', vent_o7: 'technomania101 (Fupi, CC0)', memory_o7: 'Pilgrimage (Ondrosik, CC0)', lab_o7: 'Slow Piano Intermission (Spring Spring, CC0)', drive_o6: 'Tense Drive (beardalaxy, CC0)', roof_o6: 'bravery run (MintoDog, CC0)', media_o6: 'transmission 1 (SRG774, CC0)', plane_o5: 'Horizon Surfer (congusbongus, CC0)', debate_o5: 'I need a heroïc figure (Komiku, CC0)', timeline_o4: 'City Sunshine (Kevin MacLeod · FreePD, CC0)', flash_o4: "Beat 'Em Up Jazz Club (Spring Spring, CC0)", library_o3: 'Dotted Stories (Ondrosik, CC0)', catch_o3: 'My Street (congusbongus, CC0)', plant_o3: 'sleepy little mouse (Tsorthan Grove, CC0)', morning_o2: 'Swaying (Ondrosik, CC0)', walk_o2: 'Advertime (Rafael Krux, CC0)', ice_o2: 'Talking Cute (Chiptune) (Pro Sensory, CC0)', shadow_o2: "In Search of the Rainbow's End (TRG Banks, CC0)", dream_o1: 'whispered (Ondrosik, CC0)', home_o1: 'Cherry Blossom (John Bartmann, CC0)', snap_o1: 'Tiny Plastic Video Games (HoliznaCC0, CC0)', map_o1: 'Introduction to your adventure (Komiku, CC0)', gate_o1: 'late night lullaby (oji, CC0)', morning_t8: 'Peer Gynt: Morning Mood (Grieg · Musopen, CC0)', proposal_t8: 'A Small Town On Pluto (HoliznaCC0, CC0)', blackout_t8: 'Sinister Abode (Zane Little, CC0)', restored_t8: 'The Tiny General (SG80_MED1A, CC0)', lobby_t7: 'Not Like The Others (Twelvety9, CC0)', server_t7: 'cyber core (oglsdl, CC0)', customs_t7: 'Innocent Jade (John Bartmann, CC0)', archive_t7: 'ghost for life 4 (xik, CC0)', shred_t7: 'Action Investigation (Komiku, CC0)', victor_t7: 'The Confrontation (Umplix, CC0)', flood_t6: 'sundaystorm (iamoneabe, CC0)', boat_t6: 'Tension (Komiku, CC0)', shelter_t6: 'moonlit lullaby for the lost (Tsorthan Grove, CC0)', gen_t6: 'Hopeful (Rafael Krux, CC0)', resolve_t6: 'Wake up, heroic figure (Komiku, CC0)', rec_t5: 'Calm and Cold Space (MrPork, CC0)', hall_t5: 'Well-Tempered Clavier I: Prelude No. 1 (Kimiko Ishizaka · J. S. Bach, CC0)', plaza_t5: 'Before the Big Bang (HoliznaCC0, CC0)', breaker_t5: 'MindStream (DST, CC0)', storm_t5: 'rain and thunders (kindland, CC0)', shop_t4: 'Quiet Saturday (Komiku, CC0)', tower_t4: 'Words (HoliznaCC0, CC0)', dusk_t4: 'nostalgic (version 2025) (Ondrosik, CC0)', chase_t4: 'The Upside Down World (Komiku, CC0)', night_t4: 'Gymnopédie No. 3 (Teknopazzo · Erik Satie, CC0)', ruins_t3: 'Nebula Pi (John Bartmann, CC0)', memorial_t3: 'Blue Moment (Koi-discovery, CC0)', nightcenter_t3: 'Un désert (Komiku, CC0)', hideout_t3: 'Abandoned Subway (John Bartmann, CC0)', factcheck_t3: 'whispered – music box and celesta (Ondrosik, CC0)', battery_t3: 'Interstellar Space (John Bartmann, CC0)', handcar_t3: 'Space Chase (Romariogrande, CC0)', jobcenter_t2: 'Ambient Seattle 2024 (Paul Kuniholm, CC0)', ride_t2: 'Running Through the Fields (John Bartmann, CC0)', street_t2: 'Sax and Piano (Maarten Schellekens, CC0)', circuit_t2: 'Crystal Light 10 (Hji Zerena, CC0)', dinner_t2: 'Dumplings For Two (John Bartmann, CC0)', night_t2: 'The Old Haunt (HoliznaCC0, CC0)', dream_t1: 'Vortex Temporalis (Koi-discovery, CC0)', home_t1: 'Coming Home (Twelvety9, CC0)', center_t1: 'Back on the Wagon (John Bartmann, CC0)', loading_t1: 'A Small Town On Pluto (HoliznaCC0, CC0)', forklift_t1: 'Toy Soldiers (Zane Little, CC0)', evening_t1: 'Goodbye Good Times (HoliznaCC0, CC0)', lobby_r8: 'Ambiant Hope (Komiku, CC0)', planes_r8: 'Ukulele Song (Rafael Krux, CC0)', career_r8: 'Open Oceans (John Bartmann, CC0)', endhigh_r8: 'Symphony No. 2 III (Brahms · Musopen, CC0)', endlow_r8: 'Death Valley Waltz (Lucas Gonze, CC0)', queue_r7: 'outpost (Tsorthan Grove, CC0)', fire_r7: 'Running from something (Augmentality, CC0)', truth_r7: 'the world fell silent (Tsorthan Grove, CC0)', ruins_r7: 'refraction (Tsorthan Grove, CC0)', noon_r7: 'Blessed Return (John Bartmann, CC0)', shelter_r6: 'light through a pale window (Tsorthan Grove, CC0)', flood_r6: 'Cut Scene 1 (Pro Sensory, CC0)', cross_r6: 'Emotional Blockbuster 2 (Rafael Krux, CC0)', circle_r6: 'Whispered (Ondrosik, CC0)', capture_r6: 'Alien Invasion (Rafael Krux, CC0)', recall_r6: 'Dark Ambience (SpringySpringo, CC0)', plaza_r5: 'Inspiration (Rafael Krux, CC0)', stealth_r5: 'Algorithmic (Pro Sensory, CC0)', class_r5: 'Eclaicie (GillesK, CC0)', choice_r5: 'Skin cells touch (Brandon75689, CC0)', appeal_r5: 'In the middle of nowhere Remix (Reemax, CC0)', dusk_r4: 'Heart of the Old Country (John Bartmann, CC0)', poem_r4: 'Esther (Kistol, CC0)', star_r4: 'A Midnights Dream (Tsorthan Grove, CC0)', reset_r4: 'Waves of Longing (Ondrosik, CC0)', farm_r3: 'Prelude No. 1 in C, BWV 846 (Kimiko Ishizaka, CC0)', nexus_r3: 'Satin Danger (Kevin MacLeod, CC0)', card_r3: 'Karst Mountains (neolein, CC0)', confess_r3: 'Symphony No. 3, III (Musopen, CC0)', walk_r2: 'First Stop (TRG Banks, CC0)', home_r2: 'a place i call home (Tsorthan Grove, CC0)', idiom: 'Ukulele Song (Rafael Krux, CC0)', roof_r2: 'Calm Piano 1 (cynicmusic, CC0)', lab: 'Calm Ambient 2 (cynicmusic, CC0)', school: 'Happy Whistling Ukulele (Rafael Krux, CC0)', bookclub: 'Drifting Piano (HoliznaCC0, CC0)', dusk_r: 'Entre un Molle y un Banjo (Gabriel Donayres, CC0)', hearing: 'Dramatic Cinema (Frenchyboy, CC0)', rehearsal: 'Slow Stride Loop (isaiah658, CC0)', end_hope: 'Blessed Return (John Bartmann, CC0)', end_forest: 'Melody Vollen (Tozan, CC0)', end_lonely: 'daydream (Tsorthan Grove, CC0)', dawn: 'Drifting Piano (HoliznaCC0, CC0)', ruins: 'Sad Scene Music (SeKa, CC0)', truth: 'Fragile Memories (Ondrosik, CC0)', memspace: 'The Beach Where Dreams Die (Chloe Wolfe, CC0)', memrun: 'Danger Escape (Fupi, CC0)', noon: 'Labirint (Ondrosik, CC0)', flood: 'The Eye Which Watches (StumpyStrust, CC0)', drone: 'Energetic Electro Tune (TinyWorlds, CC0)', shelter: 'A Bedtime Confession (Ondrosik, CC0)', resolve: 'Ending Scene (nene, CC0)', plaza: 'Calm Before the Storm (Ondrosik, CC0)', firewall: 'Electric City (Tsorthan Grove, CC0)', recall: 'Dream 2 (TokyoGeisha, CC0)', drain: 'For Ivanka 1 (Ondrosik, CC0)', stealth: 'Narrow Corridors (TinyWorlds, CC0)', theme: '불빛의 약속', day: '순환하는 도시', tension: '들켜버린 마음', memory: '기억의 조각', game: '작업 라인' };
const players = [new Audio(), new Audio()]; players.forEach(a => { a.loop = true; a.preload = 'auto'; a.volume = 0; });
let cur = -1, curName = null, pendingMusic = null, fadeRaf = 0, duck = 1;
export function playMusic(name, { fade = 1600 } = {}) {
  if (name === curName) return;
  if (!ctx || ctx.state !== 'running') { pendingMusic = name; curName = null; }
  const prev = cur >= 0 ? players[cur] : null;
  if (!name) { curName = null; fadeTo(prev, null, fade); return; }
  curName = name; cur = (cur + 1) % 2; const next = players[cur];
  next.src = `${ASSET_BASE}audio/music/${name}.ogg`; next.currentTime = 0; next.volume = 0;
  next.play().catch(() => { pendingMusic = name; curName = null; });
  fadeTo(prev, next, fade);
}
function fadeTo(out, inn, ms) {
  cancelAnimationFrame(fadeRaf); const t0 = performance.now(); const v0 = out ? out.volume : 0;
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    if (out) out.volume = Math.max(0, v0 * (1 - k));
    if (inn) inn.volume = Math.min(1, S.bgm * duck * k);
    if (k < 1) fadeRaf = requestAnimationFrame(step); else if (out) out.pause();
  };
  step();
}
export function currentMusic() { return curName; }
// 대화·문제 풀이 때 음악을 살짝 줄이기
export function duckMusic(on) { duck = on ? 0.55 : 1; if (cur >= 0 && curName) players[cur].volume = S.bgm * duck; }
export function setVolumes({ bgm, sfx }) {
  if (bgm != null) { S.bgm = bgm; if (cur >= 0 && curName) players[cur].volume = bgm * duck; try { setAmbienceVolume(); } catch {} }
  if (sfx != null) { S.sfx = sfx; if (sfxGain) sfxGain.gain.value = sfx; }
  saveS();
}
// 다른 탭으로 가면 음악 멈춤
document.addEventListener('visibilitychange', () => { if (cur < 0 || !curName) return; if (document.hidden) players[cur].pause(); else players[cur].play().catch(() => {}); });
export async function withMusic(name, fn) { const prev = curName; playMusic(name, { fade: 800 }); try { return await fn(); } finally { if (prev) playMusic(prev, { fade: 1500 }); } }

/* ---------- 장소 환경음 (따로 한 겹, 음악 아래에 깔림) ---------- */
const amb = [new Audio(), new Audio()]; amb.forEach(a => { a.loop = true; a.preload = 'auto'; });
let ambCur = -1, ambName = null, ambRaf = 0, ambPending = null;
const AMB_VOL = 0.75;
export function playAmbience(name, { fade = 2000 } = {}) {
  if (name === ambName) return;
  const prev = ambCur >= 0 ? amb[ambCur] : null; ambName = name || null;
  let next = null;
  if (name) { ambCur = (ambCur + 1) % 2; next = amb[ambCur]; next.src = `${ASSET_BASE}audio/amb/${name}.ogg`; next.currentTime = 0; next.volume = 0; next.play().catch(() => { ambPending = name; ambName = null; }); }
  cancelAnimationFrame(ambRaf); const t0 = performance.now(), v0 = prev ? prev.volume : 0;
  const step = () => { const k = Math.min(1, (performance.now() - t0) / fade); if (prev) prev.volume = Math.max(0, v0 * (1 - k)); if (next) next.volume = Math.min(1, S.bgm * AMB_VOL * k); if (k < 1) ambRaf = requestAnimationFrame(step); else if (prev && prev !== next) prev.pause(); };
  step();
}
addEventListener('pointerdown', () => { if (ambPending) { const n = ambPending; ambPending = null; playAmbience(n); } }, { passive: true });
document.addEventListener('visibilitychange', () => { if (ambCur < 0 || !ambName) return; if (document.hidden) amb[ambCur].pause(); else amb[ambCur].play().catch(() => {}); });
export function setAmbienceVolume() { if (ambCur >= 0 && ambName) amb[ambCur].volume = S.bgm * AMB_VOL; }
