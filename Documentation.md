# Chronos Documentation

## 1. Engage

- **Goal:** The primary objective was to design and build a simple, yet powerful, full-stack time planner. The focus was on creating a seamless and intuitive experience for users to organize their daily lives, while ensuring the architecture is robust, secure, and scalable enough to be integrated into future projects.
- **Core Idea:** The concept was inspired by the need for effective time management. Chronos was designed to go beyond simple scheduling by supporting multiple customizable calendars, handling different types of events (arrangements, tasks, reminders), and facilitating real-time collaboration through event and calendar sharing.

## 2. Investigate

During the research and planning phase, the following key technical decisions were made:

- **Database Architecture:** A NoSQL database (MongoDB) was chosen for its flexibility and natural ability to map complex relationships (like Users, Calendars, and Events) using document references. 
- **Authentication & Security:** A stateless authentication system using JSON Web Tokens (JWT) was implemented. Passwords are securely hashed using `bcrypt`. A token blacklist mechanism ensures secure logouts, and email confirmation flows are handled via Nodemailer.
- **Event Types & Defaults:** To reflect real-life planning, events were divided into three distinct categories:
  - *Arrangements:* Meetings with a default duration (e.g., 1 hour).
  - *Tasks:* Actionable items with deadlines and a "done" status.
  - *Reminders:* Simple time-based alerts.
- **Third-Party API Integration:** A public holidays API (Nager.Date) was integrated to automatically fetch and display national holidays based on the user's region.
- **Collaborative Roles & Permissions:** A flexible membership model was designed to allow users to share calendars. Users can be assigned different roles (Owner, Editor, Viewer) with distinct permissions (e.g., Editors can create events but cannot delete the calendar itself).
- **Dockerization:** The entire project (Frontend, Backend, and Database) was containerized using Docker Compose to ensure a consistent development environment and easy deployment.

## 3. Act: Basic

- **User & Calendar Management:** The backend automatically creates a default "Main" calendar for every newly registered user. Users can create additional calendars, assign them custom colors, descriptions, and choose to hide or delete them (except for the Main calendar).
- **Event Generation:** Users can create events in two ways: by clicking on an empty slot in the calendar UI (opens a modal) or by clicking the "Add Event" button (redirects to a separate page). Users can override the default calendar color and assign a specific color to individual events for better visual distinction.
- **Invitations & Sharing:** Users can invite others to their calendars via email. Once accepted, the invited user becomes a member with a specific role, allowing multiple users to interact with the same calendar.
- **Advanced Search & Filtering:** The "Events" tab includes a comprehensive search bar, allowing users to filter events by name, specific timeframe, event category, and even a specific calendar.
- **Visual Implementation & Responsiveness:** The frontend features a custom calendar with multiple views (Day, Week, Month, Year). The UI is fully responsive, adapting seamlessly to different screen resolutions, including mobile devices and tablets. The weekly view includes week numbers, and events are displayed proportionally according to their duration. 

## 4. Act: Creative

To make the application more unique and user-friendly, the following creative features were implemented:

- **Push & Email Notifications:** Users receive email notifications for upcoming events. Two types of alerts are triggered automatically: one 15 minutes before the event starts, and a final reminder 1 minute before the event begins.
- **Custom Themes:** A dark/light theme toggle was implemented across the entire application, allowing users to customize their viewing experience.
- **Social Links:** User profiles support links to their social networks (Telegram, Discord, LinkedIn), which are displayed as clickable icons on public profiles.
- **Responsive & Interactive UI:** Events are fully clickable, displaying a detailed preview modal. In the "Year" view, hovering over a day with events displays a custom tooltip with the event list.

---

## 5. Program Algorithm

The application follows a classic MVC-inspired REST architectural pattern using React, Node.js, Express, and MongoDB:

1. **Initialization & Deployment:** The environment is spun up using `docker-compose`, which launches three separate containers: the React frontend, the Node.js backend, and the MongoDB database. The backend establishes a secure connection to the database.
2. **Request Lifecycle & Execution:**
   - **Incoming Request:** A client (React) sends an HTTP request to the backend API (e.g., fetching events, creating a new calendar).
   - **Authentication & Authorization:** Protected routes pass through a JWT authentication middleware. The system validates the token and checks the user's role (Owner, Editor, Viewer) to ensure they have the necessary permissions for the requested action.
   - **Controller Logic & Validation:** The controller extracts and sanitizes incoming data. It performs strict validation on dates, event categories, and user inputs (e.g., ensuring a meeting doesn't end before it starts).
   - **Database Interaction:** Mongoose models are used to query or mutate data. For example, creating a new event updates the `Event` collection, while adding a member updates the `CalendarMember` collection.
   - **Response:** The server returns an appropriate HTTP status code and a structured JSON response. The frontend then updates its state (via Redux) and renders the updated data to the user.
3. **Frontend Flow:** The React app utilizes Redux Toolkit for state management. When a user interacts with the UI (e.g., clicking on a blank space in the calendar), the frontend either opens a modal or redirects to a new page, capturing the data and sending it to the backend API.