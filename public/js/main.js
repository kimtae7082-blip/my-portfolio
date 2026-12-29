document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('portfolio-grid');
  const projectNav = document.getElementById('project-nav');
  const modal = document.getElementById('project-modal');
  const modalBody = document.getElementById('modal-body');
  const filters = [...document.querySelectorAll('#projects .filter-btn')];
  let projects = [];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const safeUrl = value => { try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) ? esc(url.href) : ''; } catch { return ''; } };
  const sectionId = index => 'project-' + (index + 1);
  const openModal = project => {
    if (!/^[A-Za-z0-9_-]{11}$/.test(project.youtubeId || '')) return;
    modalBody.innerHTML = '<h2>' + esc(project.title) + '</h2><p>' + esc(project.description) + '</p><div class="video-container"><iframe title="프로젝트 영상" src="https://www.youtube-nocookie.com/embed/' + esc(project.youtubeId) + '" allowfullscreen></iframe></div><a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + safeUrl(project.demoUrl) + '">YouTube에서 보기 ↗</a>';
    modal.showModal();
  };
  function render(category = 'all') {
    grid.replaceChildren();
    projects.forEach((project,index) => {
      if (category !== 'all' && project.category !== category) return;
      const article = document.createElement('article');
      article.className = 'project realm-' + (index + 1);
      article.id = sectionId(index);
      const isVideo = project.type === 'video', demo = safeUrl(project.demoUrl), github = safeUrl(project.githubUrl);
      let buttons = '';
      if (isVideo && project.youtubeId) buttons += '<button class="btn btn-primary open-modal">영상 보기 ▷</button>';
      else if (demo) buttons += '<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + demo + '">앱 방문 </a>';
      if (github) buttons += '<a class="btn btn-secondary" target="_blank" rel="noopener noreferrer" href="' + github + '">들어가기 </a>';
      if (!buttons) buttons = '<span class="unavailable">' + esc(project.status || '아직 등록된 결과물 링크가 없습니다.') + '</span>';
      article.innerHTML = '<div><p class="project-meta">' + esc(project.category) + '</p><h3 class="card-title">' + esc(project.title) + '</h3><p class="card-desc">' + esc(project.description) + '</p><div class="tags">' + (project.tags || []).map(tag => '<span class="tag">' + esc(tag) + '</span>').join('') + '</div><div class="btn-group">' + buttons + '</div></div><div class="project-visual ' + (isVideo ? 'video' : '') + '"><div class="visual-top"><span>' + (isVideo ? 'VIDEO CONTENT' : 'WEB APPLICATION') + '</span><span>' + (isVideo ? '▷' : '↗') + '</span></div><div class="visual-center">' + (isVideo ? 'AI 영상<br>콘텐츠' : esc(project.visualTitle || '웹 프로젝트')) + '</div><div class="visual-label">' + esc((project.tags || []).slice(0,3).join(' · ')) + '</div></div>';
      article.querySelector('.open-modal')?.addEventListener('click', () => openModal(project));
      grid.appendChild(article);
    });
    if (!grid.children.length) grid.textContent = '해당 분류에 등록된 프로젝트가 없습니다.';
  }
  function setFilter(category) {
    filters.forEach(btn => {const active = btn.dataset.category === category; btn.classList.toggle('active', active); btn.setAttribute('aria-pressed', String(active));});
    render(category);
  }
  filters.forEach(btn => btn.addEventListener('click', () => setFilter(btn.dataset.category)));
  modal.querySelector('.close-btn').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => modalBody.replaceChildren());
  document.querySelector('nav').addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    if (link.closest('.project-nav')) setFilter('all');
    document.querySelectorAll('nav a').forEach(a => {a.classList.toggle('active', a === link); a.removeAttribute('aria-current');});
    link.setAttribute('aria-current', 'location');
  });
  async function load() {
    try {
      const response = await fetch('/projects.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('API call failed');
      projects = await response.json();
      projectNav.innerHTML = projects.map((project,index) => '<a href="#' + sectionId(index) + '">' + esc(project.title) + '</a>').join('');
      render();
    } catch (err) {
      grid.textContent = '프로젝트를 불러오지 못했습니다. Node.js 서버가 실행 중인지 확인하세요.';
      console.error(err);
    }
  }
  load();
});
