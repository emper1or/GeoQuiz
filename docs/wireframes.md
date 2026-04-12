FRONTEND SCREENS (7 Key Pages)
1. Landing Page (/)
Purpose: User chooses role and enters the app
Components:
Header: Logo, Login button, How it works link
Hero: Title, subtitle, 2 CTA buttons (I'm Teacher / I'm Student)
How It Works: 3-step visual guide
Footer: Links (About, Contact, Help, Privacy)
Navigation:
"I'm Teacher" → /auth/login
"I'm Student" → /student/join
2. Login Page (/auth/login)
Purpose: Teacher authentication
Components:
Form: Email input, Password input
Button: "Login"
Links: Register, Forgot password, Back to home
API: POST /api/v1/auth/login
3. Teacher Dashboard (/teacher/dashboard)
Purpose: View quizzes, create new ones
Components:
Sidebar: Navigation (Quizzes, Results, Settings)
CTA Button: "+ Create Quiz"
Table: Quiz list (Title, Class, Status, Actions)
Header: User profile, Logout
API: GET /api/v1/quizzes, POST /api/v1/quizzes
4. Quiz Builder (/teacher/quizzes/new | /teacher/quizzes/[id]/edit)
Purpose: Create/edit quiz with objects
Components:
Step Indicator: 4 steps (Name → Objects → Settings → Done)
Form: Quiz title, Class name
Object List: Add/remove geographic objects
Settings: Error radius slider, Time limit selector
Buttons: Back, Next, Save Draft
API: POST /api/v1/quizzes, PUT /api/v1/quizzes/[id], POST /api/v1/quizzes/[id]/objects
5. Session Launch (/teacher/sessions/[id])
Purpose: Launch session, show code, monitor connections
Components:
Session Code: Large 6-character code display
Buttons: Refresh code, Fullscreen mode
Student List: Connected students with status (✅/⏳/❌)
Counter: "X of Y connected"
CTA Button: "▶ START SESSION"
API: POST /api/v1/sessions/[id]/start, GET /api/v1/sessions/[id]/students
WebSocket: ws://api/v1/sessions/[id]/students
6. Student Quiz View (/student/quiz/[session_code])
Purpose: Complete quiz on interactive map
Components:
Map: Leaflet interactive map (full width)
Question Panel: Current object name, Object counter (X of Y)
Controls: Previous button, Submit button
Progress Bar: Visual progress indicator
Zoom Controls: +/- buttons
API: POST /api/v1/sessions/join, POST /api/v1/answers
WebSocket: ws://api/v1/sessions/[id]/answers
7. Results Page (/teacher/sessions/[id]/results)
Purpose: View class results, export data
Components:
Summary Cards: Average score, Best result, Worst result
Results Table: Student name, Correct, Errors, Score, Status
Filters: By object, By student
Action Buttons: Save to journal, Export CSV
Navigation: Back to quizzes, New session
API: GET /api/v1/sessions/[id]/results, GET /api/v1/sessions/[id]/results/export