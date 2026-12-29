// 영상·디자인 작업 목록입니다. 작품을 추가하려면 public/works.json에 항목을 하나 더 적으세요.
document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('works-grid'), modal = document.getElementById('work-modal'), body = document.getElementById('work-body');
  const filters = [...document.querySelectorAll('.work-filter')];
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
  let works = [];

  function open(work) {
    const title = el('h2', '', work.title); title.id = 'work-name';
    body.replaceChildren(el('p', 'project-meta', work.label), title, el('p', '', work.description));
    if (work.video) {
      const video = el('video', 'work-video');
      Object.assign(video, { src: work.video, poster: work.thumb, controls: true, autoplay: true, playsInline: true });
      video.setAttribute('aria-label', work.title + ' 영상');
      body.append(video);
    } else if (work.image) {
      const image = el('img', 'work-image');
      Object.assign(image, { src: work.image, alt: work.title + ' 결과물' });
      body.append(image);
    }
    if (work.tools) body.append(el('p', 'work-tools', '사용 도구: ' + work.tools));
    modal.showModal();
    modal.scrollTop = 0;
  }

  function render(type) {
    grid.replaceChildren(...works.filter(work => type === 'all' || work.type === type).map(work => {
      const linked = !work.video && !work.image && work.link;
      const card = el(linked ? 'a' : 'button', 'work-card');
      if (linked) Object.assign(card, { href: work.link, target: '_blank', rel: 'noopener noreferrer' });
      else { card.type = 'button'; card.addEventListener('click', () => open(work)); }
      const thumb = el('span', 'work-thumb'), image = el('img');
      Object.assign(image, { src: work.thumb, alt: '', loading: 'lazy' });
      thumb.append(image, el('span', 'work-badge', linked ? '기존 포트폴리오에서 보기 ↗' : work.type === 'video' ? '▶ 영상 보기' : '크게 보기'));
      const info = el('span', 'work-info'), tags = el('span', 'tags');
      tags.append(...work.tags.map(tag => el('span', 'tag', tag)));
      info.append(el('span', 'project-meta', work.label), el('strong', 'work-title', work.title), tags);
      card.append(thumb, info);
      return card;
    }));
  }

  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(item => { item.classList.toggle('active', item === button); item.setAttribute('aria-pressed', String(item === button)); });
    render(button.dataset.type);
  }));
  modal.querySelector('.close-btn').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => body.replaceChildren());

  try {
    const response = await fetch('/works.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('works.json ' + response.status);
    works = await response.json();
    render('all');
  } catch (error) {
    grid.textContent = '작업 목록을 불러오지 못했습니다.';
    console.error(error);
  }
});
