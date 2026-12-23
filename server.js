const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS 설정
app.use(cors());

// public 폴더를 정적 파일 제공 디렉토리로 설정
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// 포트폴리오 프로젝트 데이터 (새로운 결과물이 생길 때마다 여기에 객체를 추가)
const projectsFile = path.join(__dirname, 'public', 'projects.json');

// 프로젝트 목록 반환 API
app.get('/api/projects', (req, res) => {
  res.sendFile(projectsFile);
});

// 서버 실행
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
