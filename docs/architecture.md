geoquiz/
├── frontend/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (teacher)/
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── quizzes/
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [id]/edit/page.tsx
│   │   │   └── sessions/
│   │   │       ├── [id]/page.tsx
│   │   │       └── [id]/results/page.tsx
│   │   ├── (student)/
│   │   │   ├── join/page.tsx
│   │   │   └── quiz/[code]/page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/ (shadcn components)
│   │   ├── maps/ (Leaflet components)
│   │   ├── forms/ (React Hook Form components)
│   │   └── layouts/ (Header, Footer, Sidebar)
│   ├── lib/
│   │   ├── api.ts (Axios instance)
│   │   ├── utils.ts (helpers)
│   │   └── store.ts (Zustand stores)
│   ├── types/
│   │   ├── index.ts
│   │   └── api.ts
│   ├── hooks/
│   ├── styles/
│   │   └── globals.css
│   ├── public/
│   ├── .env.local
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── auth.py
│   │   │       ├── quizzes.py
│   │   │       ├── sessions.py
│   │   │       ├── answers.py
│   │   │       └── results.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   ├── database.py
│   │   │   └── dependencies.py
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── quiz.py
│   │   │   ├── session.py
│   │   │   └── answer.py
│   │   ├── schemas/
│   │   │   ├── user.py
│   │   │   ├── quiz.py
│   │   │   ├── session.py
│   │   │   └── answer.py
│   │   ├── services/
│   │   │   ├── auth_service.py
│   │   │   ├── quiz_service.py
│   │   │   └── session_service.py
│   │   └── main.py
│   ├── alembic/
│   │   ├── versions/
│   │   ├── env.py
│   │   └── script.py.mako
│   ├── tests/
│   │   ├── test_auth.py
│   │   ├── test_quizzes.py
│   │   └── test_sessions.py
│   ├── .env
│   ├── requirements.txt
│   ├── Dockerfile
│   └── pytest.ini
│
├── docker/
│   ├── nginx/
│   │   └── nginx.conf
│   └── docker-compose.yml
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
│
├── .env.example
├── .gitignore
├── README.md
├── Makefile
└── PROMPT.md (this file)