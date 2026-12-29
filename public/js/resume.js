// 소개·이력 내용은 public/resume.json에 있고, 작품 관리 화면의 "내 이력"에서 고칠 수 있습니다. 비어 있는 항목은 빈칸으로 보입니다.
document.addEventListener('DOMContentLoaded', async () => {
  const $ = id => document.getElementById(id);
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
  const slot = (tag, className, text) => el(tag, className + (text ? '' : ' blank'), text);
  try {
    const response = await fetch('/resume.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('resume.json ' + response.status);
    const resume = await response.json();
    // 작품 페이지에는 연락처만 있으므로 소개 내용은 내 소개 페이지에서만 채웁니다.
    if ($('intro')) {
    if (resume.job) $('job').textContent = resume.job;
    $('strengths').replaceChildren(...resume.strengths.map(text => slot('li', 'strength', text)));
    for (const key of ['career', 'school', 'training', 'certificates']) {
      $(key).replaceChildren(...resume[key].map(item => {
        const row = el('li'), body = el('div');
        body.append(slot('strong', 'entry', item.name));
        if (item.place || !item.name) body.append(slot('span', 'place', item.place));
        if (item.detail) body.append(el('p', '', item.detail));
        row.append(item.period || !item.name ? slot('span', 'period', item.period) : el('span', 'period'), body);
        return row;
      }));
    }
    const about = resume.about;
    if (about) {
      $('about-title').textContent = about.title; $('about-text').textContent = about.text;
      $('about-tags').replaceChildren(...about.tags.map(tag => el('span', 'tag', tag)));
      for (const [id, list] of [['about-work', about.work], ['data-work', about.dataWork]]) $(id).replaceChildren(...list.map(text => el('li', 'strength', text)));
      $('data-tools').replaceChildren(...about.dataTools.map(line => { const row = el('div'), at = line.indexOf(':'); row.append(el('dt', '', line.slice(0, Math.max(at, 0)).trim()), el('dd', '', line.slice(at + 1).trim())); return row; }));
      $('about-skills').replaceChildren(...about.skills.map(skill => {
        const row = el('li'), head = el('div'), track = el('div', 'track'), fill = el('span');
        head.append(el('span', '', skill.name), el('span', '', skill.level + '%')); fill.style.width = skill.level + '%'; track.append(fill); row.append(head, track);
        return row;
      }));
    }
    }
    if (resume.email) { const link = el('a', '', resume.email); link.href = 'mailto:' + resume.email; $('email').replaceChildren(link); }
    else $('email').className = 'blank';
  } catch (error) { console.error(error); }
});
