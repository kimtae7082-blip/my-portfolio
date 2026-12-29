const $ = selector => document.querySelector(selector);
const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const TYPES = { works: [['video', '🎬 영상'], ['design', '🖼 디자인']], projects: [['web', '🌐 웹사이트'], ['video', '🎬 영상']] };
const LABELS = { video: ['VIDEO EDITING', 'MOTION GRAPHICS', '3D · CGI', 'SNS CONTENTS'], design: ['DESIGN', 'POSTER', 'CHARACTER DESIGN', 'DETAIL PAGE'] };
const MAX = 95 * 1024 * 1024;
const form = $('#form'), editor = $('#editor');
let data = { works: [], projects: [] }, kind = 'works', draft = null, dragged = null, toastTimer;

async function api(url, options = {}) {
  let response;
  try { response = await fetch('/admin/api' + url, { ...options, headers: { 'X-Admin': '1', ...options.headers } }); }
  catch { throw new Error('관리 화면이 꺼져 있어요. 검은 창을 다시 켜 주세요.'); }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || '문제가 생겼어요. 다시 해 주세요.');
  return body;
}
const post = (url, body = {}) => api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const upload = async (folder, blob) => (await api('/file/' + folder, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob })).path;
function toast(message, bad) {
  const box = $('#toast'); box.textContent = message; box.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { box.className = ''; }, bad ? 9000 : 3500);
}

/* ---------- 목록 ---------- */
async function refresh() { data = await api('/data'); draw(); await showStatus(); }
async function showStatus() {
  const { changed, ahead, unavailable } = await api('/status'), waiting = changed || ahead;
  $('#publish').disabled = unavailable || !waiting;
  $('#status').textContent = unavailable ? 'Git을 쓸 수 없는 폴더예요' : waiting ? '● 아직 올리지 않은 변경이 있어요' : '✓ 모두 올라가 있어요';
}
function draw() {
  const list = data[kind];
  document.querySelectorAll('.tabs button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.kind === kind)));
  $('#hint').textContent = `모두 ${list.length}개 · 그림을 끌어서 순서를 바꿀 수 있어요. 바꾼 뒤에는 오른쪽 위 "GitHub에 올리기"를 눌러 주세요.`;
  $('#list').replaceChildren(...list.map((item, index) => {
    const picture = make('div', { className: 'pic', draggable: true }, item.thumb ? '' : '대표 프로젝트');
    if (item.thumb) picture.append(make('img', { src: item.thumb, alt: '', draggable: false }));
    picture.append(make('span', { textContent: item.type === 'design' ? '디자인' : item.type === 'video' ? '영상' : '웹사이트' }));
    const move = (label, to, name) => make('button', { textContent: label, ariaLabel: `${item.title} ${name}`, title: name, disabled: to < 0 || to >= list.length, onclick: () => reorder(item.id, to) });
    const card = make('article', { className: 'item' }, picture, make('div', { className: 'info' }, make('strong', { textContent: item.title }), make('p', { textContent: item.description })),
      make('div', { className: 'row' }, make('button', { className: 'edit', textContent: '수정', ariaLabel: item.title + ' 수정', onclick: () => edit(item) }), move('앞으로', index - 1, '앞으로'), move('뒤로', index + 1, '뒤로'),
        make('button', { className: 'del', textContent: '삭제', ariaLabel: item.title + ' 삭제', onclick: () => remove(item) })));
    picture.addEventListener('dragstart', event => { dragged = item.id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', item.title); card.classList.add('drag'); });
    picture.addEventListener('dragend', () => { dragged = null; card.classList.remove('drag'); });
    card.addEventListener('dragover', event => { if (dragged !== null) { event.preventDefault(); card.classList.add('over'); } });
    card.addEventListener('dragleave', () => card.classList.remove('over'));
    card.addEventListener('drop', event => { if (dragged !== null) { event.preventDefault(); if (dragged !== item.id) reorder(dragged, index); } });
    return card;
  }));
}
async function run(action, message) { try { await action(); await refresh(); if (message) toast(message); } catch (error) { toast(error.message, true); } }
const reorder = (id, to) => run(() => post(`/${kind}/move`, { id, to }));
function remove(item) {
  const box = $('#ask'); $('#ask-text').textContent = `"${item.title}"을(를) 지울까요?`; box.returnValue = ''; box.showModal();
  box.onclose = () => { if (box.returnValue === 'yes') run(() => post(`/${kind}/delete`, { id: item.id }), '지웠어요.'); };
}
$('#ask').querySelectorAll('button').forEach(button => button.addEventListener('click', () => $('#ask').close(button.value)));

/* ---------- 추가 · 수정 창 ---------- */
function edit(item) {
  draft = { item, file: null, thumbBlob: null, autoThumb: !item, url: null };
  form.reset(); $('#error').textContent = '';
  $('#editor-title').textContent = item ? '수정하기' : kind === 'works' ? '새 작품 추가' : '새 프로젝트 추가';
  $('#types').replaceChildren(...TYPES[kind].map(([value, name], index) => make('label', {}, make('input', { type: 'radio', name: 'type', value, checked: item ? item.type === value : index === 0, onchange: changeType }), name)));
  if (item) {
    ['title', 'description', 'label', 'tools'].forEach(name => { form.elements[name].value = item[name] || ''; });
    form.elements.tags.value = (item.tags || []).join(', ');
    form.elements.youtube.value = item.youtubeId ? 'https://youtu.be/' + item.youtubeId : '';
    form.elements.link.value = (kind === 'projects' ? item.githubUrl : item.link) || '';
  }
  document.querySelectorAll('[data-for=works]').forEach(node => { node.hidden = kind !== 'works'; });
  showThumb(item?.thumb); drawType(); showMedia(item?.video || item?.image);
  editor.showModal(); editor.scrollTop = 0;
}
const currentType = () => form.elements.type.value;
function changeType() { setFile(null); draft.thumbBlob = null; draft.autoThumb = true; form.elements.label.value = ''; showThumb(''); drawType(); const same = draft.item?.type === currentType(); if (same) { showThumb(draft.item.thumb); showMedia(draft.item.video || draft.item.image); } }
function drawType() {
  const type = currentType(), video = type === 'video', works = kind === 'works';
  $('#file').accept = video ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp,image/gif';
  $('#drop-title').textContent = video ? '영상 파일을 여기에 끌어다 놓거나 눌러서 고르세요' : '디자인 이미지를 여기에 끌어다 놓거나 눌러서 고르세요';
  $('#drop-help').textContent = video ? 'MP4, 95MB까지' : 'JPG · PNG · WebP, 세로로 긴 이미지도 괜찮아요';
  $('#youtube-field').hidden = !video; $('#youtube-help').textContent = works ? '파일 대신 쓸 수 있어요' : '';
  $('#link-field').hidden = works ? !(video && draft.item?.link) : video;
  $('#thumb-help').textContent = video ? '영상에서 자동으로 만들어져요.' : '이미지 윗부분으로 자동으로 만들어져요.';
  $('#labels').replaceChildren(...(LABELS[type] || []).map(value => make('option', { value })));
}
function setFile(file) { if (draft.url) URL.revokeObjectURL(draft.url); draft.file = file; draft.url = file ? URL.createObjectURL(file) : null; showMedia(draft.url); }
function showMedia(source) {
  const box = $('#preview'); box.replaceChildren(); $('#thumb-frame').hidden = true;
  if (!source || kind !== 'works') return null;
  const video = currentType() === 'video', node = video ? make('video', { controls: true, muted: true, playsInline: true, preload: 'auto' }) : make('img', { alt: '미리보기' });
  node.src = source; box.append(node); $('#thumb-frame').hidden = !video;
  return node;
}
const showThumb = source => { $('#thumb').hidden = !source; if (source) $('#thumb').src = source; else $('#thumb').removeAttribute('src'); };

// 영상 장면이나 그림을 4:3 썸네일로 줄입니다.
function toThumb(node) {
  const width = node.videoWidth || node.naturalWidth, height = node.videoHeight || node.naturalHeight, canvas = make('canvas', { width: 800, height: 600 }), scale = Math.max(800 / width, 600 / height), context = canvas.getContext('2d');
  context.fillStyle = '#fff'; context.fillRect(0, 0, 800, 600);
  context.drawImage(node, (800 - width * scale) / 2, height > width ? 0 : (600 - height * scale) / 2, width * scale, height * scale);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.86));
}
async function useThumb(node) { draft.thumbBlob = await toThumb(node); showThumb(URL.createObjectURL(draft.thumbBlob)); }
const once = (node, good, bad = 'error') => new Promise((resolve, reject) => { node.addEventListener(good, resolve, { once: true }); node.addEventListener(bad, () => reject(new Error()), { once: true }); });

async function chooseFile(file) {
  const video = currentType() === 'video'; $('#error').textContent = '';
  if (!file) return;
  try {
    if (!$('#file').accept.split(',').includes(file.type)) throw new Error(video ? 'MP4 영상만 넣을 수 있어요. 영상 편집 프로그램에서 MP4로 내보내 주세요.' : 'JPG, PNG, WebP 이미지만 넣을 수 있어요.');
    if (file.size > MAX) throw new Error(`파일이 ${Math.round(file.size / 1048576)}MB예요. 95MB까지 넣을 수 있으니 용량을 줄이거나 유튜브 주소를 써 주세요.`);
    setFile(file);
    const node = $('#preview').firstChild;
    try {
      await once(node, video ? 'loadeddata' : 'load');
      if (video && !node.videoWidth) throw new Error();
      if (video) { const seeked = once(node, 'seeked'); node.currentTime = Math.min(node.duration * 0.35 || 0, 5); await seeked; }
    } catch { setFile(null); throw new Error(video ? '이 영상은 웹에서 재생되지 않는 형식이에요. H.264 MP4로 다시 내보내 주세요.' : '이 이미지를 열 수 없어요.'); }
    if (draft.autoThumb || !$('#thumb').src) await useThumb(node);
    if (!form.elements.title.value) form.elements.title.value = file.name.replace(/\.[^.]+$/, '').slice(0, 80);
    if (video) form.elements.youtube.value = '';
  } catch (error) { $('#error').textContent = error.message; }
}
$('#file').addEventListener('change', event => { chooseFile(event.target.files[0]); event.target.value = ''; });
$('#thumb-frame').addEventListener('click', () => { draft.autoThumb = false; useThumb($('#preview').firstChild); });
$('#thumb-file').addEventListener('change', async event => {
  const file = event.target.files[0]; event.target.value = ''; if (!file) return;
  const image = make('img', { src: URL.createObjectURL(file) });
  try { await once(image, 'load'); draft.autoThumb = false; await useThumb(image); } catch { $('#error').textContent = '이 이미지를 열 수 없어요.'; }
});
for (const name of ['dragenter', 'dragover']) $('#drop').addEventListener(name, event => { event.preventDefault(); $('#drop').classList.add('over'); });
for (const name of ['dragleave', 'drop']) $('#drop').addEventListener(name, event => { event.preventDefault(); $('#drop').classList.remove('over'); });
$('#drop').addEventListener('drop', event => chooseFile(event.dataTransfer.files[0]));
// 상자 밖에 놓아도 파일이 열리면서 화면이 넘어가지 않게 합니다.
for (const name of ['dragover', 'drop']) addEventListener(name, event => { if (event.dataTransfer?.types.includes('Files')) event.preventDefault(); });

form.addEventListener('submit', async event => {
  event.preventDefault(); $('#error').textContent = '';
  const button = $('#save'), type = currentType(), same = draft.item?.type === type, field = name => form.elements[name].value.trim();
  const body = { id: draft.item?.id, type, tags: field('tags').split(',') };
  ['title', 'description', 'label', 'tools', 'youtube', 'link'].forEach(name => { body[name] = field(name); });
  try {
    if (!body.title) throw new Error('제목을 적어 주세요.');
    if (kind === 'works') {
      const key = type === 'video' ? 'video' : 'image';
      if (type === 'video' && !draft.file && !(same && draft.item.video) && !body.youtube && !body.link) throw new Error('영상 파일을 넣거나 유튜브 주소를 적어 주세요.');
      if (type === 'design' && !draft.file && !same) throw new Error('디자인 이미지를 넣어 주세요.');
      button.disabled = true; button.textContent = '저장하는 중…';
      body[key] = draft.file ? await upload(type, draft.file) : same ? draft.item[key] : '';
      body.thumb = draft.thumbBlob ? await upload(type, draft.thumbBlob) : same ? draft.item.thumb : '';
    }
    button.disabled = true;
    await post(`/${kind}/save`, body);
    editor.close(); await refresh(); toast('저장했어요. 다 바꿨으면 "GitHub에 올리기"를 눌러 주세요.');
  } catch (error) { $('#error').textContent = error.message; }
  finally { button.disabled = false; button.textContent = '저장'; }
});
form.querySelectorAll('.close').forEach(button => button.addEventListener('click', () => editor.close()));
editor.addEventListener('close', () => { $('#preview').replaceChildren(); if (draft?.url) URL.revokeObjectURL(draft.url); });

document.querySelectorAll('.tabs button').forEach(button => button.addEventListener('click', () => { kind = button.dataset.kind; draw(); }));
$('#add').addEventListener('click', () => edit(null));
$('#publish').addEventListener('click', async () => {
  const button = $('#publish'); button.disabled = true; button.textContent = '올리는 중…';
  try { await post('/publish'); toast('GitHub에 올렸어요!'); } catch (error) { toast(error.message, true); }
  finally { button.textContent = 'GitHub에 올리기'; showStatus().catch(() => {}); }
});
refresh().catch(error => toast(error.message, true));
