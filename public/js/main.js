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
    modalBody.innerHTML = '<h2>' + esc(project.title) + '</h2><p>' + esc(project.description) + '</p><div class="video-container"><iframe title="프로젝트 영상" src="https://www.youtube-nocookie.com/embed/' + esc(project.youtubeId) + '" allowfullscreen></iframe></div><a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + safeUrl(project.demoUrl) + '">YouTube에서 보기</a>';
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
      if (isVideo && project.youtubeId) buttons += '<button class="btn btn-primary open-modal">영상 보기</button>';
      else if (demo) buttons += '<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + demo + '">앱 방문 </a>';
      if (github) buttons += '<a class="btn btn-secondary" target="_blank" rel="noopener noreferrer" href="' + github + '">' + (/^https:\/\/github\.com\//.test(github) ? 'GitHub 보기' : '들어가기') + '</a>';
      if (!buttons) buttons = '<span class="unavailable">' + esc(project.status || '아직 등록된 결과물 링크가 없습니다.') + '</span>';
      const thumb = project.image || (isVideo && project.youtubeId ? 'https://i.ytimg.com/vi/' + project.youtubeId + '/hqdefault.jpg' : '');
      const label = isVideo ? '<span>VIDEO</span>' : '';
      article.innerHTML = '<div class="project-text"><p class="project-meta">PROJECT ' + String(index + 1).padStart(2, '0') + ' · ' + esc(project.category) + '</p>' + (project.team ? '<p class="team"><strong>팀 프로젝트</strong>' + esc(project.team) + '</p>' : '') + '<h2 class="card-title">' + esc(project.title) + '</h2><p class="card-desc">' + esc(project.description) + '</p>' + (project.role ? '<p class="role-note"><strong>맡은 일</strong>' + esc(project.role) + '</p>' : '') + '<div class="tags">' + (project.tags || []).map(tag => '<span class="tag">' + esc(tag) + '</span>').join('') + '</div><div class="btn-group">' + buttons + '</div></div><div class="frame"><div class="frame-bar" aria-hidden="true"><i></i><i></i><i></i>' + label + '</div><div class="frame-view ' + (thumb ? '' : 'art') + '">' + (thumb ? '<img src="' + esc(thumb) + '" alt="' + esc(project.title) + ' 화면" loading="lazy">' : '') + '</div></div>';
      article.querySelector('.open-modal')?.addEventListener('click', () => openModal(project));
      grid.appendChild(article);
    });
    grid.hidden = !grid.children.length;
  }
  function setFilter(category) {
    filters.forEach(btn => {const active = btn.dataset.category === category; btn.classList.toggle('active', active); btn.setAttribute('aria-pressed', String(active));});
    render(category);
  }
  filters.forEach(btn => btn.addEventListener('click', () => setFilter(btn.dataset.category)));
  modal.querySelector('.close-btn').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => modalBody.replaceChildren());
  async function load() {
    try {
      const response = await fetch('/projects.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('API call failed');
      projects = await response.json();
      projectNav.innerHTML = projects.map((project,index) => '<a href="#' + sectionId(index) + '">' + esc(project.title) + '</a>').join('');
      render(filters.find(btn => btn.classList.contains('active'))?.dataset.category);
    } catch (err) {
      grid.textContent = '프로젝트를 불러오지 못했습니다. Node.js 서버가 실행 중인지 확인하세요.';
      console.error(err);
    }
  }
  load();
});
