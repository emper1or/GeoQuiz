# GeoQuiz — AI Agent Project Specification

## 🎯 Project Overview
**GeoQuiz** — Web platform for geography teachers to create and conduct interactive map-based quizzes in real-time.

**Users:**
- **Teacher**: Creates quizzes, launches sessions, views results
- **Student**: Connects via code, marks locations on map, gets instant feedback

**MVP Goal**: End-to-end flow — Teacher creates quiz → Launches session → Students answer → Results available

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Leaflet, Zustand, TanStack Query |
| Backend | FastAPI, Python 3.11+, SQLAlchemy, Pydantic, JWT, WebSocket, Redis |
| Database | PostgreSQL 15+ |
| DevOps | Docker, Docker Compose, Nginx, GitHub Actions, Debian 11/12 |

---

## 📊 Database Schema

```sql
users (id, email, password_hash, role, first_name, last_name, created_at, is_active)
quizzes (id, teacher_id, title, description, class_name, error_radius_km, time_limit_sec, status, created_at)
quiz_objects (id, quiz_id, name, latitude, longitude, order_index, created_at)
sessions (id, quiz_id, code, status, started_at, ended_at, created_at)
session_students (id, session_id, student_name, connected_at, is_ready)
answers (id, session_id, student_id, object_id, latitude, longitude, is_correct, distance_km, submitted_at)
results (id, session_id, student_id, correct_count, total_count, score_percent, completed_at)