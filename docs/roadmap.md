# GeoQuiz — Development Roadmap

## Project Status: 🟡 In Progress

**Last Updated:** 2026-04-12
**Current Sprint:** Sprint 2 (Session Flow)

---

## 🎯 Sprint 1: MVP Core (Weeks 1-2)

### Phase 1.1: Project Setup
- [x] Initialize Next.js 14 project with TypeScript
- [x] Setup Tailwind CSS + shadcn/ui
- [x] Configure FastAPI backend structure
- [x] Setup Docker Compose (frontend, backend, db, redis, nginx)
- [x] Configure PostgreSQL database
- [x] Setup Redis for caching
- [x] Create .env.example and documentation

### Phase 1.2: Authentication
- [x] Create User model (SQLAlchemy)
- [x] Implement JWT auth (access + refresh tokens)
- [x] POST /api/v1/auth/register endpoint
- [x] POST /api/v1/auth/login endpoint
- [x] GET /api/v1/auth/me endpoint
- [x] Frontend: Login page (/auth/login)
- [x] Frontend: Register page (/auth/register)
- [x] Protected routes middleware

### Phase 1.3: Quiz CRUD
- [x] Create Quiz and QuizObject models
- [x] POST /api/v1/quizzes (create)
- [x] GET /api/v1/quizzes (list)
- [x] GET /api/v1/quizzes/[id] (details)
- [x] PUT /api/v1/quizzes/[id] (update)
- [x] DELETE /api/v1/quizzes/[id] (delete)
- [x] Frontend: Teacher Dashboard (/teacher/dashboard)
- [x] Frontend: Quiz Builder (/teacher/quizzes/new)

### Phase 1.4: Basic Map
- [x] Integrate Leaflet map
- [x] Create map component with click handler
- [x] Display geographic objects on map
- [x] Frontend: Student Quiz View (/student/quiz/[code])

---

## 🎯 Sprint 2: Session Flow (Weeks 3-4)

### Phase 2.1: Session Management
- [x] Create Session and SessionStudent models
- [x] POST /api/v1/sessions (create with 6-digit code)
- [x] POST /api/v1/sessions/[id]/start
- [x] POST /api/v1/sessions/[id]/end
- [x] GET /api/v1/sessions/[id]/students
- [x] POST /api/v1/sessions/join/{code} (student join by code)
- [x] GET /api/v1/sessions (list teacher's sessions)

### Phase 2.2: Real-time Features
- [x] Setup WebSocket connection
- [x] WS /api/v1/sessions/[id]/ws (student updates)
- [x] Frontend: Session Launch page (/teacher/sessions/[id])
- [x] Live student connection status
- [x] Frontend: Student Join page (/student/join)
- [x] Frontend: Student Quiz Taking page (/quiz/[id]/take)

### Phase 2.3: Answer Submission
- [x] Create Answer model
- [x] POST /api/v1/answers (submit)
- [x] Calculate distance and correctness (Haversine formula)
- [x] WS /api/v1/sessions/[id]/answers (feedback via broadcast)
- [x] Frontend: Submit answer flow

---

## 🎯 Sprint 3: Results & Polish (Weeks 5-6)

### Phase 3.1: Results System
- [x] Create Results API (no separate model needed, uses Answer model)
- [x] GET /api/v1/sessions/[id]/results
- [x] Calculate statistics (average, best, worst)
- [x] GET /api/v1/sessions/[id]/results/export (CSV)
- [x] Frontend: Results page (/teacher/sessions/[id]/results)

### Phase 3.2: UI/UX Polish
- [x] Loading states for all async operations
- [x] Error handling and error pages
- [x] Toast notifications
- [ ] Responsive design (mobile-friendly)
- [ ] Accessibility improvements

### Phase 3.3: Testing & Deployment
- [x] Write backend unit tests (pytest) — 8 tests passing
- [ ] Write frontend integration tests
- [ ] Setup GitHub Actions CI/CD
- [ ] Configure production environment
- [ ] Deploy to Debian server
- [ ] Setup SSL certificates
- [ ] Performance optimization

---

## 🐛 Known Issues
- None yet

## 📝 Notes
- Use UUID for all primary keys
- JWT tokens: 15min access, 7d refresh
- Error radius default: 50km
- Time limit default: 60 seconds per object

## 🔗 Quick Links
- [Architecture](./architecture.md)
- [PRD](./prd.md)
- [Wireframes](./wireframes.md)