# SprintPulse — Complete Project Architecture & Code Guide

This document explains how **SprintPulse** (your Jira-inspired Project Status Reporting Dashboard) works from end to end—how the frontend, backend, database, authentication, live syncing, file uploads, and cloud deployment all connect, along with real code examples from the project in simple English.

---

## 1. Big Picture: How Everything Fits Together

SprintPulse is structured as a **monorepo** with two separate apps inside one repository:

- **`client/`** — The website (React + Vite + Tailwind CSS + TanStack React Query) that runs in the user's browser.
- **`server/`** — The backend REST API (Node.js + Express + Mongoose) that handles security, permissions, business logic, and talks to MongoDB Atlas.

```mermaid
flowchart LR
    Browser["User Browser (React + Vite on Vercel)"]
    API["Express REST API (Vercel Serverless)"]
    DB[("MongoDB Atlas\nUsers, Projects, Tasks")]
    Cloud["Cloudinary CDN\nPDF, Excel, CSV, PPT"]

    Browser -->|"1. JSON API calls + JWT Token"| API
    API -->|"2. Mongoose queries (filtered by role)"| DB
    Browser -->|"3. Direct file upload (FormData + Progress)"| Cloud
    Cloud -->|"4. Returns secure_url & public_id"| Browser
    Browser -->|"5. Saves file metadata to Task"| API
```

### Why This Tech Stack Was Chosen

| Piece | Choice | Why We Used It |
| :--- | :--- | :--- |
| **Frontend UI** | React 19 + Vite + Tailwind CSS v4 | Fast development, crisp enterprise UI, and tiny production bundles for Vercel. |
| **Data Syncing** | TanStack React Query (`refetchInterval: 3000`) | Automatically refreshes Manager/Admin views every 3 seconds without page reloads, and works cleanly with Vercel Serverless Functions (unlike Socket.io, which needs a persistent always-on server). |
| **Routing** | `react-router-dom` | Protects `/developer`, `/manager`, and `/admin` routes and redirects logged-out users to `/login`. |
| **Backend API** | Node.js + Express | Lightweight REST API that runs both locally (`node --watch`) and as a Vercel Serverless Function (`server/api/index.js`). |
| **Database** | MongoDB Atlas + Mongoose (+ In-Memory fallback) | Stores users, projects, tasks, notes, links, and attachment metadata in the cloud. Includes an automatic in-memory fallback if `MONGO_URI` is empty. |
| **Authentication** | `bcryptjs` + `jsonwebtoken` (JWT) | Passwords are never stored in plain text (hashed with `bcryptjs`), and login issues a signed 30-day JWT token. |
| **File Storage** | Cloudinary (Direct Unsigned Upload) | Keeps heavy PDF/Excel/PPT binaries out of MongoDB (512 MB free limit) and bypasses Vercel's 4.5 MB request body limit by uploading directly from browser → Cloudinary. |

---

## 2. Folder & File Map

```text
project-tracker-SNA/
├── package.json                       # Convenience scripts (dev:server, dev:client, build:client)
├── .gitignore                         # Prevents .env secrets and node_modules from reaching GitHub
├── ARCHITECTURE.md                    # This guide
│
├── server/                            # Backend (Node.js + Express)
│   ├── vercel.json                    # Routes all incoming Vercel requests to api/index.js
│   ├── .env.example                   # Template showing required backend env variables
│   ├── api/index.js                   # Vercel Serverless entry point (exports Express app)
│   └── src/
│       ├── index.js                   # Local dev server entry point (starts app.listen on port 5000)
│       ├── app.js                     # Express setup: CORS, JSON parser, DB middleware, routes, error handler
│       ├── config/db.js               # Connects to MongoDB Atlas (with cached serverless connection)
│       ├── middleware/auth.js         # Creates JWTs (signAuthToken) & guards routes (requireAuth, requireRole)
│       ├── models/
│       │   ├── User.js                # User schema (name, email, hashed password, role, isActive)
│       │   ├── Project.js             # Project schema (name, code, status, taskCounter, createdBy)
│       │   └── Task.js                # Task schema (key, title, status, priority, blockerNote, notes, links, attachments)
│       ├── routes/
│       │   ├── auth.js                # /api/auth/signup, /api/auth/login, /api/auth/me
│       │   ├── admin.js               # /api/admin/users (list, change role, enable/disable)
│       │   ├── projects.js            # /api/projects (list, create, edit, attachments)
│       │   ├── tasks.js               # /api/tasks (list, create, edit, delete, task attachments)
│       │   ├── dashboard.js           # /api/dashboard/summary & /api/dashboard/developers
│       │   └── seed.js                # /api/seed (ensures admin account exists)
│       └── store/
│           └── dataStore.js           # Unified data layer (runs on MongoDB OR in-memory fallback)
│
└── client/                            # Frontend (React + Vite + Tailwind)
    ├── vercel.json                    # Rewrites all SPA routes (/login, /developer, /admin) to index.html
    ├── .env.example                   # Template for VITE_API_URL & Cloudinary env variables
    ├── vite.config.js                 # Vite + Tailwind plugin + local /api proxy to localhost:5000
    └── src/
        ├── main.jsx                   # Mounts React + QueryClientProvider
        ├── App.jsx                    # BrowserRouter + AuthProvider + Role-based ProtectedRoute rules
        ├── index.css                  # Tailwind import + blue pulse animation + custom thin scrollbars
        ├── api/client.js              # Central fetch() helper that attaches JWT Bearer token to every API call
        ├── context/AuthContext.jsx    # Stores logged-in user/token and provides login, signup, logout
        ├── constants/taskOptions.js   # Statuses, priorities, and badge colors
        ├── hooks/
        │   └── useUpdatedTaskHighlights.js  # Detects changed tasks every 3s poll & pulses them blue for 2s
        ├── utils/
        │   ├── cloudinaryUpload.js    # Validates file type/size & uploads straight to Cloudinary with progress %
        │   ├── csvExport.js           # Generates & downloads Excel-compatible CSV status reports
        │   └── formatters.js          # Formats due dates, overdue checks, relative times, file sizes
        ├── pages/
        │   ├── LoginPage.jsx          # Login screen (Manager/Developer role dropdown + password eye toggle)
        │   ├── SignupPage.jsx         # Developer-only signup screen
        │   └── DashboardPage.jsx      # Main workspace for Developer, Manager, and Admin
        └── components/
            ├── ProtectedRoute.jsx     # Redirects unauthenticated or wrong-role users
            ├── TopBar.jsx             # Header, Live indicator, Admin tabs, +New Project/Task, Sign Out
            ├── ProjectSidebar.jsx     # Scrollable left sidebar with Up/Down arrows & project counts
            ├── KpiSummaryBar.jsx      # 4 KPI cards: Total, In Progress, Blocked (red), Completion %
            ├── FilterToolbar.jsx      # Developer dropdown, Search, Priority/Status filters, Board/Table, Export CSV
            ├── KanbanBoard.jsx        # 4 independently scrollable columns + drag-and-drop
            ├── TaskCard.jsx           # Task card with status dropdown, blocker, notes, links, attachments
            ├── TaskTable.jsx          # Compact reporting table view
            ├── TaskAttachments.jsx    # Per-task Cloudinary upload, preview, download, and delete
            ├── TaskModal.jsx          # Create/Edit Task modal (typed project, notes, links, files)
            ├── ProjectModal.jsx       # Create/Edit Project modal
            ├── PdfPreviewModal.jsx    # In-app iframe PDF viewer + Download / Open in New Tab
            └── AdminUsersPanel.jsx    # Admin User Management table (change roles & enable/disable users)
```

---

## 3. How the Backend Connects to MongoDB & Vercel

### Why Vercel Serverless Needs Special Handling
On a traditional server, your app boots once and stays running forever. On **Vercel Serverless Functions**, the server spins up on demand, handles requests, and can go to sleep when idle.

To make Express work seamlessly on Vercel:
1. **`server/vercel.json`** tells Vercel to send every URL (`/(.*)`) to `server/api/index.js`.
2. **`server/api/index.js`** simply exports the Express `app`.
3. **`server/src/config/db.js`** caches the MongoDB `connectionPromise` so warm requests reuse the existing database connection instead of opening a new one on every API call.
4. **`server/src/app.js`** runs a lightweight middleware before every route to ensure the database is connected and the default Admin account exists.

#### Sample Code — `server/src/config/db.js`
```js
let connectionPromise = null;
let mongoConnected = false;

export async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    mongoConnected = false;
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    mongoConnected = true;
    return true;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, { bufferCommands: false })
      .then(() => {
        mongoConnected = true;
        return true;
      })
      .catch((error) => {
        connectionPromise = null;
        mongoConnected = false;
        throw error;
      });
  }

  return connectionPromise;
}
```

#### Sample Code — Startup Middleware in `server/src/app.js`
```js
app.use(async (req, res, next) => {
  try {
    await connectDB();
    await ensureAdminSeeded();
    next();
  } catch (error) {
    next(error);
  }
});
```

---

## 4. Authentication, Passwords & JWT Flow

### How Passwords Are Protected
When a user signs up (or when the Admin account is seeded from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), the server **never** stores the raw password. It scrambles the password using **`bcryptjs`** (`bcrypt.hash(password, 10)`). On login, `bcrypt.compare` verifies the password against the stored hash.

### How Login Role Checking Works
On the login page, the **Sign In As** dropdown defaults to **`Manager`**, followed by **`Developer`**:
- If you select **`Developer`**, only users with `role === 'developer'` can sign in.
- If you select **`Manager`**, users with `role === 'manager'` **or** `role === 'admin'` (`sna2care@gmail.com`) can sign in. The backend checks the database and automatically recognizes Admin as `role: 'admin'`.
- Public signup (`POST /api/auth/signup`) **always forces `role: 'developer'`**—even if someone tries to tamper with the request body and send `role: 'admin'`. Only an existing Admin can promote a Developer to Manager.

### How JWT Sessions Work (30-Day Expiry)
Once login succeeds, the server creates a signed **JSON Web Token (JWT)** valid for **30 days** (`expiresIn: '30d'`). The React frontend saves this token in `localStorage` and sends it in the `Authorization: Bearer <token>` header on every API call.

#### Sample Code — `server/src/middleware/auth.js`
```js
export function signAuthToken(user) {
  const payload = {
    userId: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '30d' });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await findUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is disabled. Contact an administrator.' });
    }

    req.user = {
      userId: String(user._id),
      role: user.role,
      name: user.name,
      email: user.email
    };
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    next(error);
  }
}
```
Notice why `requireAuth` looks up the user in MongoDB via `findUserById(decoded.userId)`: if an Admin disables a user or changes their role, that change takes effect **immediately** on their very next API call.

---

## 5. Strict Data Isolation & Role Permissions

Every `Project` and `Task` document stores `createdBy` (the creator's `User` ID) and `createdByName`.

1. **Developer (`/developer`):**
   - When a developer calls `GET /api/projects`, `GET /api/tasks`, or `GET /api/dashboard/summary`, the backend forces `createdBy: req.user.userId`. Developer A **cannot** see Developer B's data.
   - When editing or deleting a task, project, or attachment, the backend verifies `String(item.createdBy) === String(req.user.userId)` and rejects unauthorized access with `403 Forbidden`.
   - Two different developers can even create projects with the exact same name or code (e.g., `KAM`) without colliding, because MongoDB uses compound unique indexes: `{ createdBy: 1, code: 1 }` on `Project` and `{ projectId: 1, key: 1 }` on `Task`.

2. **Manager (`/manager`):**
   - Read-only across **all developers**. Can filter by a specific developer using `?developerId=...`, search across all tasks, view notes/links/attachments, and export CSV reports.
   - Any write route (`POST`, `PATCH`, `DELETE` on projects/tasks) is blocked by `requireRole('developer')` on the backend.

3. **Admin (`/admin`):**
   - Sees the exact same live monitoring view as Manager, **plus** the **User Management** tab backed by `/api/admin/users` (`requireRole('admin')`) to promote/demote users between `Developer` and `Manager` or disable/enable accounts.

#### Sample Code — Data Isolation Helper in `server/src/store/dataStore.js`
```js
function buildScopeFilter(user, developerId) {
  if (user.role === 'developer') {
    return { createdBy: user.userId };
  }
  if (developerId && developerId !== 'all') {
    return { createdBy: developerId };
  }
  return {};
}
```

---

## 6. REST API Endpoints & Sample Code

### Complete API Reference

| Group | Method & Path | Who Can Call | What It Does |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Returns `{ status: 'ok', storage: 'mongodb' | 'in-memory' }` |
| **Auth** | `POST /api/auth/signup` | Public | Creates a new `developer` account and returns JWT |
| | `POST /api/auth/login` | Public | Verifies email, password, active status, and selected role; returns JWT |
| | `GET /api/auth/me` | Logged-in user | Returns current user profile from JWT |
| **Admin** | `GET /api/admin/users` | `admin` | Lists all users (passwords excluded) |
| | `PATCH /api/admin/users/:id/role` | `admin` | Changes a user's role (`developer` ↔ `manager`) |
| | `PATCH /api/admin/users/:id/status` | `admin` | Enables or disables an account (`isActive`) |
| **Projects** | `GET /api/projects` | Any logged-in | Lists projects (scoped to own for dev; all or `?developerId=` for manager/admin) |
| | `POST /api/projects` | `developer` | Creates a new project |
| | `PATCH /api/projects/:id` | `developer` (owner) | Updates project `name` or `status` (`Active` / `On Hold` / `Completed`) |
| **Tasks** | `GET /api/tasks` | Any logged-in | Lists tasks with filters `?developerId=&projectId=&status=&priority=&search=` |
| | `POST /api/tasks` | `developer` | Creates task (auto-creates project from typed `projectName` + generates Jira key like `KAM-1`) |
| | `PATCH /api/tasks/:id` | `developer` (owner) | Updates title, status, priority, blockerNote, notes, links, dueDate, or project |
| | `DELETE /api/tasks/:id` | `developer` (owner) | Deletes a task |
| | `POST /api/tasks/:id/attachments` | `developer` (owner) | Saves Cloudinary attachment metadata onto a task |
| | `DELETE /api/tasks/:id/attachments/:attachmentId` | `developer` (owner) | Removes attachment metadata from a task |
| **Summary** | `GET /api/dashboard/summary` | Any logged-in | Aggregates `totalTasks`, `todoCount`, `inProgressCount`, `blockedCount`, `doneCount`, `completionPercentage` |
| | `GET /api/dashboard/developers` | `manager`, `admin` | Returns developer list for the Manager/Admin filter dropdown |

### Sample Backend Route — `server/src/routes/tasks.js`
```js
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { developerId, projectId, status, priority, search } = req.query;
    const tasks = await listTasks({
      user: req.user,
      developerId,
      projectId,
      status,
      priority,
      search
    });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

router.post('/', requireRole('developer'), async (req, res, next) => {
  try {
    const task = await createTask(req.body, req.user);
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});
```

### Sample Frontend API Helper — `client/src/api/client.js`
Every frontend API call goes through one shared `request()` wrapper so JWT tokens and error messages are handled uniformly in one place:

```js
async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      message = response.statusText || message;
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return response.json();
}
```

---

## 7. Typed Project Names & Auto-Generated Jira Keys

Instead of forcing you to pick from a hardcoded list of projects, you can **type any project name** in the Create/Edit Task modal.

When `createTask` receives `projectName`:
1. It checks if you already have a project with that name (case-insensitive).
2. If not, `deriveBaseCode()` turns `"Mobile App Redesign"` into `"MAR"` (or `"KAMCO"` → `"KAM"`, ensuring uniqueness with `generateUniqueCode()`).
3. It atomically increments `project.taskCounter` (`$inc: { taskCounter: 1 }`) and assigns the sequential Jira key: `MAR-1`, `MAR-2`, `MAR-3`, etc.

---

## 8. Real-Time Live Syncing (Polling + Blue Pulse)

Why **3-second polling** instead of WebSockets (Socket.io)?
- Socket.io requires keeping open TCP connections in server memory, which **breaks on Vercel Serverless Functions** because serverless functions spin down after each request.
- Instead, `DashboardPage.jsx` configures TanStack React Query with:
  - `refetchInterval: 3000` (fetch fresh data every 3 seconds)
  - `refetchIntervalInBackground: true` (keeps syncing even when the Manager tab is open side-by-side and not focused)
  - `refetchOnWindowFocus: true` (syncs immediately when switching back to the tab)

### How Updated Cards Pulse Blue for 2 Seconds
`client/src/hooks/useUpdatedTaskHighlights.js` keeps a snapshot of every task's `updatedAt` timestamp:
- On the first load (or when switching filters/projects), it records the baseline timestamps without flashing.
- On every 3-second poll after that, if a task is brand-new or its `updatedAt` timestamp changed, its ID is added to `highlightedIds` for 2.2 seconds (`animate-task-pulse` CSS keyframes in `index.css`), drawing the Manager's eye straight to what changed.

---

## 9. Direct Cloudinary File Uploads (Per Task)

```mermaid
sequenceDiagram
    participant Dev as Developer Browser
    participant Cloud as Cloudinary API
    participant Server as Express API
    participant Mongo as MongoDB Atlas

    Dev->>Dev: Validate extension (.pdf, .xlsx, .xls, .csv, .ppt, .pptx) & <= 10 MB
    Dev->>Cloud: POST FormData + upload_preset (XMLHttpRequest with progress %)
    Cloud-->>Dev: Returns secure_url & public_id
    Dev->>Server: POST /api/tasks/:id/attachments (metadata JSON + JWT)
    Server->>Mongo: Verifies ownership & pushes attachment metadata to Task
    Mongo-->>Server: Updated Task
    Server-->>Dev: Returns updated Task (also visible to Manager within 3s)
```

- **PDFs** upload to `https://api.cloudinary.com/v1_1/<cloud>/auto/upload` so they can be previewed inside `PdfPreviewModal.jsx` (`<iframe>`) or downloaded.
- **Excel, CSV, and PowerPoint files** (`.xlsx`, `.xls`, `.csv`, `.ppt`, `.pptx`) upload to `https://api.cloudinary.com/v1_1/<cloud>/raw/upload` for direct one-click downloads.

---

## 10. How Frontend Routing & UI Components Work

1. **`App.jsx`** wraps the app in `<BrowserRouter>` and `<AuthProvider>`.
2. **`ProtectedRoute.jsx`** checks `isAuthenticated` and `user.role`:
   - Logged-out user → redirected to `/login`.
   - Wrong role (e.g., a Developer trying to open `/admin`) → redirected to `/developer`.
3. **`DashboardPage.jsx`** acts as the central coordinator:
   - Fetches `projects`, `tasks`, `summary` (and `developers` / `adminUsers` when authorized).
   - Passes `isDeveloper` down so interactive controls (drag-and-drop, edit/delete buttons, status dropdowns, `+ Attach` file buttons, `+ New Project`, `+ New Task`) appear **only for Developers**, while Managers and Admins see a clean read-only monitoring view with Developer badges and CSV export.
4. **Independent Scrolling (`ProjectSidebar.jsx` & `KanbanBoard.jsx`)**:
   - Both the left **Projects** card and all 4 Kanban columns (**To Do**, **In Progress**, **Blocked**, **Done**) cap their height to the viewport and render `ChevronUp` / `ChevronDown` scroll buttons automatically when items overflow—so you never have to scroll the entire page to reach the bottom item.

---

## 11. Environment Variables & Production Setup

### Backend (`server/.env` & Vercel Backend Project)
- `MONGO_URI` — MongoDB Atlas connection string (`project-tracker-sna` database).
- `JWT_SECRET` — Secret key used to sign and verify 30-day JWT tokens.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — Credentials used by `ensureAdminSeeded()` on startup.
- `CLIENT_ORIGIN` — Allowed frontend origins for CORS (e.g., `https://your-frontend.vercel.app,http://localhost:5173`).

### Frontend (`client/.env` & Vercel Frontend Project)
- `VITE_API_URL` — Deployed backend URL (e.g., `https://project-tracker-sna.vercel.app`). Locally, `vite.config.js` proxies `/api` to `http://localhost:5000`.
- `VITE_CLOUDINARY_CLOUD_NAME` — Your Cloudinary cloud name (`dxcjhfuxt`).
- `VITE_CLOUDINARY_UPLOAD_PRESET` — Unsigned upload preset (`sprintpulse_unsigned`).
