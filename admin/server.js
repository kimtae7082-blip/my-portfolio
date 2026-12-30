// 작품 관리 화면 서버입니다. 내 컴퓨터(127.0.0.1)에서만 열리고, 배포되는 server.js와는 따로 실행됩니다.
const express = require('express');
const fs = require('fs');
const path = require('path');
const { execFile, exec } = require('child_process');
const { pipeline } = require('stream/promises');

const PORT = Number(process.env.ADMIN_PORT) || 3100;
const ROOT = process.env.ADMIN_ROOT || path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const TRASH = path.join(ROOT, 'admin', 'trash');
const FILES = { works: path.join(PUBLIC, 'works.json'), projects: path.join(PUBLIC, 'projects.json') };
const RESUME = path.join(PUBLIC, 'resume.json');
// 소개·하는 일·사용 도구는 따로 보관합니다. 예전에 켜 둔 관리 창이 이력을 저장해도 지워지지 않습니다.
const ABOUT = path.join(PUBLIC, 'about.json');
const VERSION = 2; // admin/ui/admin.js의 VERSION과 같아야 합니다.
const TRACKED = ['public/resume.json', 'public/about.json', 'public/works.json', 'public/projects.json', 'public/media'];
const MAX_FILE = 95 * 1024 * 1024; // GitHub는 100MB가 넘는 파일을 받지 않습니다.
const EXTENSIONS = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

const app = express();
const fail = (message, status = 400) => Object.assign(new Error(message), { status, friendly: true });
const wrap = handler => (req, res, next) => handler(req, res).catch(next);

// 다른 웹사이트가 이 서버에 몰래 요청하지 못하게 막습니다.
app.use((req, res, next) => {
  if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return res.status(403).end();
  if (req.path.startsWith('/admin/api') && req.headers['x-admin'] !== '1') return res.status(403).end();
  res.set('Cache-Control', 'no-store');
  next();
});

const read = kind => JSON.parse(fs.readFileSync(FILES[kind], 'utf8').replace(/^\uFEFF/, ''));
function writeFile(file, content) {
  fs.writeFileSync(file + '.tmp', JSON.stringify(content, null, 2) + '\n');
  fs.renameSync(file + '.tmp', file);
}
const write = (kind, list) => writeFile(FILES[kind], list);
const text = (value, max) => String(value ?? '').trim().slice(0, max);
const tagList = value => (Array.isArray(value) ? value : []).map(tag => text(tag, 30)).filter(Boolean).slice(0, 10);
const media = value => (/^\/media\/(video|design)\/[\w.-]+$/.test(value || '') ? value : '');
function webUrl(value) {
  const url = text(value, 500);
  if (!url) return '';
  try { if (['http:', 'https:'].includes(new URL(url).protocol)) return url; } catch { /* 아래에서 안내합니다 */ }
  throw fail('주소는 https:// 로 시작해야 해요.');
}
function youtube(value) {
  const input = text(value, 300);
  if (!input) return '';
  const match = input.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/);
  if (!match) throw fail('유튜브 주소를 다시 확인해 주세요. 예: https://youtu.be/영상번호');
  return match[1];
}

function cleanWork(input, old = {}) {
  const work = {
    ...old, type: input.type === 'design' ? 'design' : 'video', title: text(input.title, 80), label: text(input.label, 40),
    description: text(input.description, 600), tools: text(input.tools, 100), tags: tagList(input.tags), thumb: media(input.thumb)
  };
  ['video', 'image', 'youtubeId', 'link'].forEach(key => delete work[key]);
  if (!work.title) throw fail('제목을 적어 주세요.');
  if (work.type === 'design') {
    work.label ||= 'DESIGN';
    work.image = media(input.image);
    if (!work.image) throw fail('디자인 이미지를 넣어 주세요.');
  } else {
    work.label ||= 'VIDEO';
    const youtubeId = youtube(input.youtube), video = media(input.video), link = webUrl(input.link);
    if (youtubeId) work.youtubeId = youtubeId;
    else if (video) work.video = video;
    else if (link) work.link = link;
    else throw fail('영상 파일을 넣거나 유튜브 주소를 적어 주세요.');
    if (youtubeId && !work.thumb) work.thumb = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
  }
  if (!work.thumb) throw fail('썸네일 이미지를 넣어 주세요.');
  return work;
}
function cleanProject(input, old = {}) {
  const isVideo = input.type === 'video', youtubeId = isVideo ? youtube(input.youtube) : '';
  const project = { ...old, type: isVideo ? 'video' : 'web', category: isVideo ? 'Video' : 'Web / API', title: text(input.title, 80), description: text(input.description, 600), tags: tagList(input.tags) };
  if (!project.title) throw fail('제목을 적어 주세요.');
  project.githubUrl = isVideo ? null : webUrl(input.link) || null;
  if (isVideo) {
    project.demoUrl = youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : null;
    if (youtubeId) project.youtubeId = youtubeId; else delete project.youtubeId;
  } else delete project.youtubeId;
  return project;
}

// 더는 쓰지 않는 파일은 지우지 않고 admin/trash 폴더로 옮겨 둡니다.
function discardUnused(before) {
  const used = new Set(read('works').flatMap(work => [work.thumb, work.video, work.image]));
  for (const file of [before.thumb, before.video, before.image].map(media).filter(Boolean)) {
    const source = path.join(PUBLIC, file);
    if (used.has(file) || !fs.existsSync(source)) continue;
    fs.mkdirSync(TRASH, { recursive: true });
    fs.renameSync(source, path.join(TRASH, `${Date.now()}-${path.basename(file)}`));
  }
}

const api = express.Router();
api.use(express.json({ limit: '1mb' }));
api.param('kind', (req, res, next, kind) => (Object.hasOwn(FILES, kind) ? next() : next(fail('없는 목록이에요.', 404))));

api.get('/data', wrap(async (req, res) => res.json({ version: VERSION, works: read('works'), projects: read('projects'), resume: { ...JSON.parse(fs.readFileSync(RESUME, 'utf8').replace(/^\uFEFF/, '')), about: JSON.parse(fs.readFileSync(ABOUT, 'utf8').replace(/^\uFEFF/, '')) } })));

api.post('/resume', wrap(async (req, res) => {
  const rows = value => (Array.isArray(value) ? value : []).slice(0, 30).map(row => ({ name: text(row?.name, 100), place: text(row?.place, 100), period: text(row?.period, 40), detail: text(row?.detail, 600) }));
  const email = text(req.body.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail('이메일 주소를 다시 확인해 주세요.');
  const lines = (value, count, max) => (Array.isArray(value) ? value : []).map(line => text(line, max)).filter(Boolean).slice(0, count);
  const about = req.body.about || {};
  writeFile(RESUME, {
    job: text(req.body.job, 100), strengths: (Array.isArray(req.body.strengths) ? req.body.strengths : []).slice(0, 3).map(value => text(value, 120)),
    career: rows(req.body.career), school: rows(req.body.school), training: rows(req.body.training), certificates: rows(req.body.certificates), email
  });
  if (req.body.about) writeFile(ABOUT, {
      title: text(about.title, 100), text: text(about.text, 1000), tags: lines(about.tags, 10, 30), dataWork: lines(about.dataWork, 8, 120), dataTools: lines(about.dataTools, 10, 120), work: lines(about.work, 8, 120),
      skills: (Array.isArray(about.skills) ? about.skills : []).map(skill => ({ name: text(skill?.name, 40), level: Math.min(100, Math.max(0, Math.round(Number(skill?.level) || 0))) })).filter(skill => skill.name).slice(0, 10)
  });
  res.json({ ok: true });
}));

api.put('/file/:folder', wrap(async (req, res) => {
  const { folder } = req.params, extension = EXTENSIONS[req.headers['content-type']];
  if (!['video', 'design'].includes(folder)) throw fail('잘못된 위치예요.');
  if (!extension) throw fail('MP4 영상이나 JPG·PNG·WebP 이미지만 넣을 수 있어요.');
  if (!(Number(req.headers['content-length']) <= MAX_FILE)) throw fail('파일이 95MB를 넘어요. 용량을 줄이거나 유튜브 주소를 써 주세요.', 413);
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${extension}`, target = path.join(PUBLIC, 'media', folder, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  try { await pipeline(req, fs.createWriteStream(target)); } catch (error) { fs.rmSync(target, { force: true }); throw error; }
  res.json({ path: `/media/${folder}/${name}` });
}));

api.post('/:kind/save', wrap(async (req, res) => {
  const { kind } = req.params, list = read(kind), index = list.findIndex(item => String(item.id) === String(req.body.id ?? ''));
  const old = index >= 0 ? list[index] : undefined, item = (kind === 'works' ? cleanWork : cleanProject)(req.body, old);
  if (old) list[index] = item;
  else if (kind === 'works') {
    const first = list.findIndex(work => work.type === item.type);
    list.splice(first < 0 ? list.length : first, 0, { id: `work-${Date.now().toString(36)}`, ...item });
  } else list.push({ id: Math.max(0, ...list.map(project => Number(project.id) || 0)) + 1, ...item });
  write(kind, list);
  if (old && kind === 'works') discardUnused(old);
  res.json({ ok: true });
}));

api.post('/:kind/delete', wrap(async (req, res) => {
  const { kind } = req.params, list = read(kind), item = list.find(entry => String(entry.id) === String(req.body.id));
  if (!item) throw fail('이미 지워진 작품이에요.', 404);
  write(kind, list.filter(entry => entry !== item));
  if (kind === 'works') discardUnused(item);
  res.json({ ok: true });
}));

api.post('/:kind/move', wrap(async (req, res) => {
  const { kind } = req.params, list = read(kind), from = list.findIndex(item => String(item.id) === String(req.body.id));
  const to = Number(req.body.to);
  if (from < 0 || !Number.isInteger(to) || to < 0 || to >= list.length) throw fail('순서를 바꿀 수 없어요.');
  list.splice(to, 0, ...list.splice(from, 1));
  write(kind, list);
  res.json({ ok: true });
}));

const git = (...args) => new Promise((resolve, reject) => execFile('git', ['-c', 'core.quotepath=false', ...args], { cwd: ROOT, timeout: 300000, maxBuffer: 1 << 24, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } },
  (error, stdout, stderr) => (error ? reject(Object.assign(error, { output: `${stdout}\n${stderr}` })) : resolve(stdout.trim()))));

async function pending() {
  const changed = (await git('status', '--porcelain', '--untracked-files=all', '--', ...TRACKED)).split('\n').filter(Boolean).length;
  const ahead = Number(await git('rev-list', '--count', '@{u}..HEAD').catch(() => '0'));
  return { changed, ahead };
}
api.get('/status', wrap(async (req, res) => {
  try { res.json(await pending()); } catch { res.json({ changed: 0, ahead: 0, unavailable: true }); }
}));

let publishing = false;
api.post('/publish', wrap(async (req, res) => {
  if (publishing) throw fail('지금 올리는 중이에요. 잠시만 기다려 주세요.', 409);
  publishing = true;
  try {
    if ((await pending()).changed) {
      await git('add', '-A', '--', ...TRACKED);
      await git('commit', '-m', 'Update portfolio works', '--', ...TRACKED);
    }
    await git('fetch');
    if (Number(await git('rev-list', '--count', 'HEAD..@{u}'))) {
      // GitHub가 더 최신이면 먼저 합칩니다. 고치던 다른 파일이 있으면 건드리지 않고 멈춥니다.
      if (await git('status', '--porcelain', '--untracked-files=no')) throw fail('GitHub에 새 내용이 있는데, 작품 말고 다른 파일도 고치는 중이에요. VS Code에서 그 파일을 먼저 커밋한 뒤 다시 눌러 주세요. 작품은 내 컴퓨터에 저장되어 있어요.', 409);
      try { await git('rebase', '@{u}'); } catch (error) { await git('rebase', '--abort').catch(() => {}); throw error; }
    }
    await git('push');
    res.json({ ok: true });
  } catch (error) {
    if (error.friendly) throw error;
    const output = error.output || error.message;
    console.error(output);
    const reason = error.code === 'ENOENT' ? 'Git이 설치되어 있지 않아요.'
      : /conflict|could not apply/i.test(output) ? 'GitHub에 있는 내용과 겹치는 부분이 있어요.'
      : /tell me who you are|user\.email/i.test(output) ? 'Git에 이름과 이메일이 설정되어 있지 않아요.'
      : /authentication|could not read username|permission|403/i.test(output) ? 'GitHub 로그인이 필요해요. VS Code에서 git push를 한 번 실행해 로그인해 주세요.'
      : /resolve host|unable to access|timed out/i.test(output) ? '인터넷 연결을 확인해 주세요.' : 'GitHub에 올리지 못했어요.';
    throw fail(`${reason} 작품은 내 컴퓨터에 저장되어 있어요.`, 502);
  } finally { publishing = false; }
}));

app.use('/admin/api', api);
app.use('/admin', express.static(path.join(__dirname, 'ui')));
app.use(express.static(PUBLIC));
app.get('/api/projects', (req, res) => res.sendFile(FILES.projects));
app.use((error, req, res, next) => {
  if (!error.friendly) console.error(error);
  if (!res.headersSent) res.status(error.status || 500).json({ message: error.friendly ? error.message : '문제가 생겼어요. 검은 창에 나온 글을 확인해 주세요.' });
});

const address = `http://localhost:${PORT}/admin/`;
function openBrowser() {
  if (process.env.ADMIN_NO_OPEN) return;
  exec(process.platform === 'win32' ? `start "" "${address}"` : process.platform === 'darwin' ? `open "${address}"` : `xdg-open "${address}"`, () => {});
}
app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  작품 관리 화면: ${address}\n  끝내려면 이 창에서 Ctrl + C 를 누르세요.\n`);
  openBrowser();
}).on('error', error => {
  if (error.code === 'EADDRINUSE') { console.log(`\n  이미 켜져 있어요: ${address}\n`); openBrowser(); } else throw error;
});
