// 소개·이력 내용은 public/resume.json에 있고, 작품 관리 화면의 "내 이력"에서 고칠 수 있습니다. 비어 있는 항목은 빈칸으로 보입니다.
document.addEventListener('DOMContentLoaded', async () => {
  const $ = id => document.getElementById(id);
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
  const slot = (tag, className, text) => el(tag, className + (text ? '' : ' blank'), text);
  try {
    const response = await fetch('/resume.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('resume.json ' + response.status);
    const resume = await response.json();
    if (resume.job) $('job').textContent = resume.job;
    $('strengths').replaceChildren(...resume.strengths.map(text => slot('li', 'strength', text)));
    for (const key of ['career', 'school', 'training', 'certificates']) {
      $(key).replaceChildren(...resume[key].map(item => {
        const row = el('li'), body = el('div');
        body.append(slot('strong', 'entry', item.name));
        if (item.place || !item.name) body.append(slot('span', 'place', item.place));
        if (item.detail) body.append(el('p', '', item.detail));
        row.append(slot('span', 'period', item.period), body);
        return row;
      }));
    }
    if (resume.email) { const link = el('a', '', resume.email); link.href = 'mailto:' + resume.email; $('email').replaceChildren(link); }
    else $('email').className = 'blank';
  } catch (error) { console.error(error); }
});
