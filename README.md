# Messenger

A one-to-one web messenger. Users register, find each other by username or email, and chat in real time with text and file attachments.

## Features

- Registration and login
- Private chats between two users, one chat per pair
- Text messages with up to 10 attached files (20 MB each)
- Editing and deleting your own messages
- Real-time delivery of new, edited and deleted messages
- Unread message counters in the chat list
- Image previews in the chat and a full-screen viewer with keyboard navigation
- Message history loaded in pages of 50
- Responsive layout: chat list and conversation side by side on desktop, one at a time on mobile

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Zustand, React Router, axios, socket.io-client, classnames |
| Backend | NestJS 12, TypeORM, class-validator, JWT, bcrypt, multer, Socket.IO, Swagger |
| Database | PostgreSQL 17 |
| Infrastructure | Docker Compose, nginx (serves the frontend and proxies the API) |
| Tooling | Vitest, oxlint, Prettier |

## Quick start

Requires Docker with Compose.

```bash
cp .env.example .env
# set JWT_SECRET in .env, for example: openssl rand -base64 48
docker compose up --build
```

- App: http://localhost:8080
- API docs (Swagger): http://localhost:8080/api/docs

To try the chat, register two users in two different browsers (or one normal and one private window) and search for one from the other.

### Environment variables

Set in the root `.env`, read by Docker Compose:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `JWT_SECRET` | yes | none | Secret used to sign access tokens. Compose refuses to start without it. |
| `DB_USER` | no | `messenger` | PostgreSQL user |
| `DB_PASSWORD` | no | `messenger` | PostgreSQL password |
| `DB_NAME` | no | `messenger` | PostgreSQL database |

When the backend runs outside Docker it reads `backend/.env`, which also accepts `DB_HOST`, `DB_PORT`, `PORT`, `UPLOAD_DIR` and `CORS_ORIGIN` (comma-separated list of allowed origins; CORS is off when unset, because in Docker everything is served from one origin).

## Project structure

```
.
├── docker-compose.yml            postgres + backend + frontend (nginx)
├── docker-compose.override.yml   exposes Postgres on localhost for local development
├── backend/
│   └── src/
│       ├── main.ts               bootstrap: global prefix /api, validation, Swagger
│       ├── app.module.ts         config, database, rate limiting, feature modules
│       ├── auth/                 register, login, JWT issuing
│       ├── users/                user entity, profile, user search
│       ├── chat/
│       │   ├── entity/           Conversation, Message, Attachment
│       │   ├── dto/              request validation and response shapes
│       │   ├── conversations.*   chat list, opening a chat, unread counters
│       │   ├── messages.*        send, edit, delete, attachment download
│       │   ├── chat.gateway.ts   Socket.IO gateway
│       │   └── storage.ts        upload limits and file storage on disk
│       ├── common/               auth guard, decorators, small helpers
│       └── migrations/           database schema
└── frontend/
    ├── nginx.conf                static files, /api and /socket.io proxy
    └── src/
        ├── api/                  axios client, API methods, shared types
        ├── stores/
        │   ├── authStore.ts      current user and token
        │   ├── chatStore.ts      combines the pieces below into one store
        │   └── chat/             state shape, user actions, socket handlers, pure helpers
        ├── lib/                  socket connection, hooks, formatting
        ├── components/           chat UI (Sidebar, ConversationView, Composer, MessageItem, ImageViewer)
        │   └── ui/               Button, TextField, Avatar, ErrorBanner
        └── pages/                Login, Register, Chat
```

## How it works

### Request flow

The browser talks to a single origin. nginx serves the built frontend and forwards `/api/*` and `/socket.io/*` to the backend, so no CORS setup is needed in Docker. Only nginx is published to the host (port 8080); Postgres and the backend are reachable only inside the Compose network.

### Authentication

Registration and login return a JWT valid for 7 days. The frontend keeps it in `localStorage` and sends it as `Authorization: Bearer <token>` on every request and in the Socket.IO handshake. A 401 response logs the user out. Passwords are hashed with bcrypt. Login and registration are rate limited per IP (10 and 5 requests per minute); the rest of the API is limited to 60 requests per minute.

### Conversations

A conversation is a pair of users stored in sorted order (`user_a_id`, `user_b_id`) with a unique index on the pair. Opening a chat with someone either returns the existing conversation or creates one, so two people can never end up with two chats, even if both press "start" at the same moment.

### Messages and real time

Messages are sent over HTTP, not over the socket: `POST /api/conversations/:id/messages` validates the request, stores the message and its files, and returns the saved message. The backend then pushes an event to both participants through Socket.IO. Each connected socket joins a room named `user:<id>`, so every open tab of a user receives the event.

| Event | Sent when |
|---|---|
| `message:new` | a message is sent |
| `message:updated` | a message is edited |
| `message:deleted` | a message is deleted |
| `conversation:new` | someone opens a new chat with the user |
| `conversation:updated` | the last message or unread count of a chat changed after a deletion |

On the frontend the socket handlers write straight into the chat store, and components re-render from there.

### Unread counters

Each conversation stores when each participant last read it. The unread count is the number of messages from the other person that are newer than that moment. Opening a chat, or receiving a message while the chat is open, calls `POST /api/conversations/:id/read`.

### Files

Uploads are handled by multer and stored on a Docker volume under random names; the original name is kept in the database. Downloading requires authentication and membership in the conversation. Only PNG, JPEG, GIF and WebP are served inline for previews. Every other type, including SVG and HTML, is sent as a download with a restrictive Content-Security-Policy, so an uploaded file cannot run scripts on the app's origin. If a request fails after its files were already written to disk, they are removed.

### Database schema

Tables: `users`, `conversations`, `messages`, `attachments`. The schema is managed by TypeORM migrations in `backend/src/migrations`, applied automatically when the backend starts. `synchronize` is disabled.

## API overview

All routes are under `/api` and, except for register, login and health, require a bearer token. Full request and response schemas are in Swagger at `/api/docs`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | Create an account, returns token and user |
| POST | `/auth/login` | Log in, returns token and user |
| GET | `/users/me` | Current user |
| GET | `/users?search=` | Find users by part of a username or exact email |
| GET | `/conversations` | My chats with last message and unread count |
| POST | `/conversations` | Open a chat with a user (creates it if needed) |
| GET | `/conversations/:id/messages` | Message history, `limit` and `before` for paging |
| POST | `/conversations/:id/messages` | Send a message (multipart: `text`, `files`) |
| POST | `/conversations/:id/read` | Mark the chat as read |
| PATCH | `/messages/:id` | Edit my message |
| DELETE | `/messages/:id` | Delete my message |
| GET | `/attachments/:id` | Download an attachment |
| GET | `/health` | Health check used by Docker |

## Development

```bash
# database only; docker-compose.override.yml exposes it on 127.0.0.1:5432
docker compose up -d postgres

# backend on http://localhost:3000 (needs backend/.env)
cd backend
npm install
npm run start:dev

# frontend on http://localhost:5173, proxies /api and /socket.io to the backend
cd frontend
npm install
npm run dev
```

Useful commands:

| Where | Command | What it does |
|---|---|---|
| backend | `npm test` | Unit tests |
| backend | `npm run test:e2e` | End-to-end smoke tests (needs a running Postgres) |
| backend | `npm run lint` | oxlint |
| backend | `npm run format` | Prettier |
| backend | `npm run migration:run` | Apply migrations manually |
| frontend | `npm run build` | Type check and production build |
| frontend | `npm run lint` | oxlint |

## Tests

Backend unit tests cover the rules that are easy to break: who may read a conversation, who may edit or delete a message, that a chat cannot be started with yourself, that a pair of users always maps to one conversation, that an empty message is rejected, and that an SVG attachment is never rendered inline.

A small end-to-end suite starts the whole application against a real database and checks the health endpoint and that protected routes reject requests without a token.

## Known limitations

- Only one-to-one chats; there are no group conversations.
- The access token lives in `localStorage` and there is no refresh token: after 7 days the user logs in again.
- A message counts as read when its chat is open, even if the browser tab is in the background.
- Files are stored on a local volume, so the backend cannot be scaled to several instances without shared storage and a Socket.IO adapter.
- The image viewer navigates only through images already loaded into the chat history.
- The end-to-end suite is a smoke test only, and there are no frontend tests yet.
