# RepairPass

RepairPass is a web-based, brand-agnostic appliance repair and service-history platform. It brings appliance details, warranty information, repair requests, and completed-service records together in one place. The project is based on the goals described in [the project synopsis](docs/RepairPass-Synopsis.pdf).

## Features

- Register appliances with category, brand, model, serial number, purchase date, and warranty duration.
- Calculate and display appliance warranty status.
- Create service requests with a problem description and preferred service date and time.
- Follow requests through assignment, technician updates, completion, and customer confirmation.
- Give technicians workflows to accept or reject assigned jobs, update job status, and record diagnosis, repair notes, parts, labour, and final cost.
- Confirm completed work with a time-limited OTP; customer confirmation closes the request and creates a service-history record.
- Keep an appliance-wise history of completed services.
- Provide role-based dashboards and administrator tools to view users and requests, assign eligible technicians, and update the administrator profile.

## User roles

- **Customer** — Manage appliances and warranty details, submit and track service requests, confirm completed repairs, and view service history.
- **Technician** — View assigned jobs, accept or reject them, update their progress, and submit repair details and costs.
- **Administrator** — View customer and technician accounts and service requests, assign eligible technicians, and manage their own profile.

Access to protected API routes and workspaces is role-based.

## Technology stack

- **Frontend:** React 18, React Router, Vite, CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication and security:** JSON Web Tokens, bcryptjs password hashing, role-based authorization
- **Other backend packages:** dotenv, CORS

## Project structure

```text
Repairpass/
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # Authentication, appliance, request, technician, admin logic
│   ├── middleware/      # Authentication, authorization, error handling
│   ├── models/          # User, appliance, request, and service-record schemas
│   ├── routes/          # Express API routes
│   ├── scripts/         # Seed and verification scripts
│   ├── utils/           # Date and OTP utilities
│   ├── .env.example     # Local environment-variable template
│   └── server.js        # Express application and API entry point
├── client/
│   ├── src/
│   │   ├── assets/      # Frontend assets
│   │   ├── components/  # Shared UI components
│   │   ├── context/     # Authentication context
│   │   ├── pages/       # Customer, technician, and admin pages
│   │   ├── services/    # API client
│   │   └── utils/       # Frontend utilities
│   ├── index.html
│   └── vite.config.js
├── docs/
│   ├── README.md
│   ├── Presentation_RepairPass.pptx
│   └── RepairPass-Synopsis.pdf
└── README.md
```

## Requirements

- Node.js 20 or later and npm
- A MongoDB instance, local or hosted, accessible to the backend

## Local setup

Clone the existing repository and install dependencies in each application directory:

```sh
git clone https://github.com/sanjana-0324-D/Repairpass.git
cd Repairpass

cd backend
npm ci
```

Create a local backend environment file from the supplied template. From `backend/`, use the matching command for your shell:

```powershell
Copy-Item .env.example .env
```

```sh
cp .env.example .env
```

Edit `backend/.env` and set values for your local environment. The template includes:

| Variable | Purpose |
| --- | --- |
| `PORT` | Backend HTTP port (template default: `5000`) |
| `NODE_ENV` | Runtime environment |
| `MONGODB_URI` | MongoDB connection string (the template uses a local database) |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `JWT_EXPIRES_IN` | Token lifetime (template default: `7d`) |
| `OTP_ENCRYPTION_KEY` | Key used by the OTP encryption utility |

Replace the example secret placeholders with your own strong, randomly generated values. The template specifies a 64-character hexadecimal value for `OTP_ENCRYPTION_KEY`. Keep `backend/.env` private; do not commit it or paste real values into documentation or logs. For MongoDB Atlas, use a connection string stored only in this local environment file.

Install the frontend dependencies in a second terminal:

```sh
cd Repairpass/client
npm ci
```

### Optional: create an administrator account

Before seeding an administrator, add your own `ADMIN_EMAIL` and strong `ADMIN_PASSWORD` to the local `backend/.env`. You can also set `ADMIN_NAME` and `ADMIN_PHONE`. From `backend/`, run:

```sh
npm run seed:admin
```

Do not use shared or example credentials for an administrator account.

## Run locally

Start the backend from the `backend/` directory:

```sh
npm run dev
```

The API listens on port `5000` by default. Check its health endpoint at <http://localhost:5000/api/health>.

Start the frontend from the `client/` directory in another terminal:

```sh
npm run dev
```

Open <http://localhost:3000>. Vite is configured to proxy `/api` requests to the backend at `http://localhost:5000`. Ensure MongoDB is running and `MONGODB_URI` points to it.

To create a production frontend bundle, run this from `client/`:

```sh
npm run build
```

## Tests

Run the backend verification suites from `backend/`:

```sh
npm run test:backend
node scripts/testCustomerWorkflow.js
node scripts/testPrompt6.js
```

These are the verification scripts included in the repository. The frontend package currently provides a production build command rather than a separate test script.

## Project documents

- [Project synopsis](docs/RepairPass-Synopsis.pdf)
- [Project presentation](docs/Presentation_RepairPass.pptx)
