Joint project: Alexey205, zhuravlenko, w76561198842663703v17

# Chronos

Chronos is a time planner: a calendar service for arrangements, reminders and tasks. Every user gets a main calendar, can create more calendars, share them with other people and invite friends to single events by email. A built-in calendar shows national holidays of the user's region, and Chronos sends email and browser notifications before events start.

The repository contains two parts and a Docker setup that runs them together with the database:

| Part | Folder | Stack |
|---|---|---|
| Backend (REST API) | [`backend/`](backend/) | Node.js, Express, MongoDB, Mongoose, JWT, Nodemailer, node-cron |
| Frontend (SPA) | [`frontend/`](frontend/) | React, Redux Toolkit, React Router, Axios, Vite |

Project notes and documentation are in [`docs/`](docs/).

## Screenshots

| Profile (calendars, upcoming events) | Calendar, month view |
|---|---|
| ![Profile](docs/images/profile.png) | ![Month view](docs/images/month.png) |

| Calendar, week view (events by duration) | Event preview |
|---|---|
| ![Week view](docs/images/week.png) | ![Event preview](docs/images/event-preview.png) |

| Event creation page | Holidays calendar |
|---|---|
| ![Create event](docs/images/create-event.png) | ![Holidays](docs/images/holidays.png) |

| Dark theme | Mobile view |
|---|---|
| ![Dark theme](docs/images/dark-theme.png) | ![Mobile](docs/images/mobile.png) |

## Features

**Guest**
- Landing page with a short description of the service
- Register (name, email, region, password), confirm the email, log in, reset a forgotten password

**User**
- **Main calendar** is created automatically on registration. It cannot be deleted or hidden
- **Own calendars**: create, rename, change the description and the color, hide or delete
- **Holidays calendar** with national holidays of the region from the profile (data from the [Nager.Date](https://date.nager.at) API)
- **Events** of three categories, each with its own behavior:
  - *arrangement* - has a start and an end, shown as a block of its duration in the week and day views
  - *reminder* - a moment in time, sends a notification when it starts
  - *task* - can be marked as done
- Two ways to create an event: click an empty cell of the calendar (a form opens on the same page) or the **Add Event** button (opens the event creation page)
- Every event has its own color, can be all-day, edited and deleted
- **Calendar views**: day, week (with ISO week numbers), month and year
- Every event is clickable and opens a preview with its details
- **Sharing**: invite people to a calendar by email with the role *editor* (can create and edit events) or *viewer* (can only see them); invite people to a single event; accept or decline invitations by the link from the letter
- Members list of a calendar; the owner can remove members, a member can leave
- **Notifications**: an email to every participant 15 minutes before any event and at the start of a reminder; browser notifications for reminders
- Events list in the profile with search and filters by category
- Profile: avatar upload, personal data, region, links to social networks, delete account; public profile page of other users
- Light and dark theme

## Tech stack

**Frontend:** React 19, Redux Toolkit (`createAsyncThunk`), React Router 7, Axios, Vite, CSS.
**Backend:** Node.js, Express 5, MongoDB, Mongoose 9, `jsonwebtoken`, `bcrypt`, `multer`, `nodemailer`, `node-cron`.
**Infrastructure:** Docker, Docker Compose, MongoDB 8 container.

## Requirements

Install on your PC before running the project:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose). Docker Desktop must be running before you use the commands below
- [Git](https://git-scm.com/)
- Optional: a Gmail account with an App Password - to send mails. Without it the letters are printed to the backend logs

Node.js and MongoDB do not have to be installed: they run inside the containers.

## How to run

1. **Clone the repository** and open the folder:

   ```bash
   git clone ssh://git@git.green-lms.app:22022/challenge-668/oorlov-12498.git

   cd chronos
   ```

2. **Create `.env`** in the root of the project from the example:

   ```bash
   # Windows
   copy .env.example .env

   # macOS / Linux
   cp .env.example .env
   ```

   ```env
   FRONT_PORT=5173
   BACK_PORT=8000

   MONGO_URI=mongodb://chronosdb:qwerty@mongo-db:27017/chronos?authSource=admin
   MONGO_USER=chronosdb
   MONGO_PASSWORD=qwerty

   JWT_SECRET=change_me_to_long_random_string
   FRONTEND_URL=http://localhost:5173

   MAIL_USER=your_email@gmail.com
   MAIL_PASS=your_app_password
   ```

   - `FRONT_PORT` and `BACK_PORT` - ports on your computer for the frontend and the backend (`5173` and `8000` by default)
   - leave the `MONGO_*` values as they are: the database container is created with them
   - `JWT_SECRET` - any long random string
   - `FRONTEND_URL` - used in the links inside the letters
   - `MAIL_USER` / `MAIL_PASS` - leave them empty to print letters to the logs instead of sending them. Then open the confirmation link from the backend logs to confirm a new account

3. **Start all services** (database, backend, frontend):

   ```bash
   docker compose up --build
   ```

   The first start downloads the images and installs the dependencies, it takes a few minutes. The database is empty on the first start: register a new account.

   For development, start with `--watch`: the containers pick up changes in `src/` without a rebuild.

   ```bash
   docker compose up --watch --no-attach mongo-db
   ```

4. Open **http://localhost:5173**. The frontend proxies every `/api` request to the backend, the API itself is at `http://localhost:8000/api`.

5. **Stop the project:**

   ```bash
   docker compose down
   ```

   Add `-v` to also delete the database volume (all users, calendars and events).

## Pages and routes

| Route | Access | Description |
|---|---|---|
| `/home` | guest | landing page |
| `/register`, `/login` | guest | authentication forms |
| `/forgot-password`, `/reset-password/:token` | guest | password reset, target of the link from the letter |
| `/confirm-email/:token` | everyone | target of the link from the confirmation letter |
| `/profile` | logged in | profile, calendars, upcoming events |
| `/profile/events`, `/profile/events/:type` | logged in | events list with search and category filter |
| `/profile/calendar/:id` | calendar members | calendar with day / week / month / year views, members, invitations |
| `/profile/calendar/:id/create-event` | owner, editor | event creation page |
| `/holiday-calendar` | logged in | national holidays of the user's region |
| `/calendar-invite/:token`, `/event-invite/:token` | logged in | accept or decline an invitation |
| `/users/:id` | logged in | public profile of a user |

## Project structure

```
chronos/
├── backend/
│   ├── src/
│   │   ├── controllers/   request handlers (auth, users, calendars, events)
│   │   ├── models/        Mongoose schemas
│   │   ├── routes/        Express routers, all under /api
│   │   ├── middlewares/   JWT check, file upload
│   │   ├── services/      reminderCron - email notifications every minute
│   │   └── utils/         mail, validation, access rights, regions
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/           axios client with the token
│   │   ├── app/, features/  Redux store and slices
│   │   ├── components/    calendar, layout, auth, ui
│   │   ├── hooks/         theme, browser reminders
│   │   ├── pages/         one file per route
│   │   └── style.css
│   └── Dockerfile
├── docs/                  project notes
├── docker-compose.yml
└── .env.example
```

## Known issues

- An event lasting several days is shown on each of its days with the same time range, and editing it from the second day onwards shifts its dates.
- Browser notifications work only while the calendar page is open.
- The holidays calendar supports a fixed list of regions (that are listed in the registration form)...
