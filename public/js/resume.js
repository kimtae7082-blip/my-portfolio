// 소개·이력 내용은 public/resume.json과 public/about.json에 있고, 작품 관리 화면의 "내 이력"에서 고칠 수 있습니다. 비어 있는 항목은 화면에 나오지 않습니다.
document.addEventListener('DOMContentLoaded', async () => {
  const $ = id => document.getElementById(id);
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
  try {
    const response = await fetch('/resume.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('resume.json ' + response.status);
    const resume = await response.json();
    // 작품 페이지에는 연락처만 있으므로 소개 내용은 내 소개 페이지에서만 채웁니다.
    if ($('about')) {
    if (resume.job) $('job').textContent = resume.job;
    const points = list => list.filter(Boolean).map(text => el('li', '', text));
    $('strengths').replaceChildren(...points(resume.strengths));
    // 한 줄: 왼쪽은 기간, 오른쪽은 이름과 작은 설명
    for (const key of ['career', 'school', 'training', 'certificates']) {
      $(key).replaceChildren(...resume[key].filter(item => item.name).map(item => {
        const row = el('li'), when = el('span', 'when'), body = el('div'), [from, to] = item.period.split(/\s*[~–]\s*/);
        if (from) when.append(el('span', '', from)); else if (key === 'career') when.append(el('span', '', '경력'));
        if (item.period !== from) when.append(el('span', '', '~ ' + (to || '')));
        body.append(el('strong', '', item.name));
        if (item.place) body.append(el('span', 'place', item.place));
        if (item.detail) body.append(el('p', '', item.detail));
        row.append(when, body);
        return row;
      }));
    }
    const saved = await fetch('/about.json', { cache: 'no-store' }), about = saved.ok ? await saved.json() : resume.about;
    if (about) {
      $('about-title').textContent = about.title; $('about-text').textContent = about.text;
      $('about-tags').replaceChildren(...about.tags.map(tag => el('span', 'tag', tag)));
      $('about-work').replaceChildren(...points(about.work)); $('data-work').replaceChildren(...points(about.dataWork));
      const group = (name, chips) => { const box = el('div', 'tool-group'), list = el('div', 'chips'); list.append(...chips); box.append(el('h3', '', name), list); return box; };
      // "데이터: Python · MySQL" 한 줄이 칸 하나가 됩니다.
      const groups = about.dataTools.map(line => { const at = line.indexOf(':'); return group(at > 0 ? line.slice(0, at).trim() : '도구', line.slice(at + 1).split('·').map(tool => tool.trim()).filter(Boolean).map(tool => el('span', 'chip', tool))); });
      if (about.skills.length) groups.push(group('영상 · 그래픽', about.skills.map(skill => el('span', 'chip', skill.name))));
      $('tool-groups').replaceChildren(...groups);
    }
    }
    for (const place of document.querySelectorAll('[data-email]')) {
      if (resume.email) { const link = el('a', '', resume.email); link.href = 'mailto:' + resume.email; place.replaceChildren(link); }
      else (place.closest('.contact-rows > div') || place).hidden = true;
    }
  } catch (error) { console.error(error); }
});
