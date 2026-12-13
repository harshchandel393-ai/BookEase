# BookEase — Service Booking & Management Platform

A full-stack web application that brings customers and service providers together through a single platform for discovering services, scheduling appointments, and managing bookings.

**Live Application:** https://book-ease-web.vercel.app/

---

## Overview

BookEase is a service-booking platform built to make the process of finding and managing everyday services more organised.

Customers can explore available services, review service details, choose an appointment date and time, and submit booking requests. Service providers have a separate workspace where they can manage their services, review incoming requests, and update appointment statuses.

The application also includes an administrative side for managing the platform.

The project was developed as a full-stack application, with a separate frontend and backend, a PostgreSQL database, and role-based access for different types of users.

## What the Application Does

BookEase is organised around three main user roles:

### 1. Customer

Customers can use the platform to:

- Create an account and log in.
- Browse available services.
- Explore service categories and service details.
- View provider and service information.
- Select an appointment date and time.
- Add additional instructions to a booking.
- Complete the demo checkout flow.
- View their bookings and track booking status.
- Manage favourite services.
- Receive booking-related notifications.
- Submit reviews and ratings after a service.

### 2. Service Provider

Providers get a dedicated workspace to manage their services and appointments.

They can:

- Access their provider dashboard.
- Create and manage service listings.
- View booking requests from customers.
- Review appointment details.
- Update booking statuses.
- Manage their service-related activity.
- View customer feedback and ratings.

### 3. Administrator

The application includes an administrative workspace for platform-level management.

Administrative functionality is intended to support the management and monitoring of users, services, bookings, and other platform activity. The exact available controls depend on the implemented admin modules.

---

## Booking Workflow

The booking process connects the customer and provider through a structured appointment lifecycle.

1. A customer opens the service marketplace.
2. The customer selects a service and views its details.
3. They choose an appointment date and time.
4. Additional instructions can be added before booking.
5. The application creates the booking and starts the checkout process.
6. The customer completes the simulated payment flow.
7. After successful demo payment verification, the booking moves to the pending state.
8. The provider can review the request and update its status.
9. The customer can track the updated booking status from their workspace.
10. Once the service is completed, the customer can submit a review.

The application also keeps customers informed through booking-related notifications.

### Booking Statuses

The booking workflow includes these statuses:

| Status | Meaning |
|---|---|
| Pending | Booking request is waiting for provider action |
| Confirmed | Provider has accepted the booking |
| Completed | Service has been marked as completed |
| Cancelled | Booking has been cancelled |

---

## Demo Payment System

BookEase currently uses a simulated payment flow for testing the complete booking experience.

The checkout process is designed to demonstrate how a payment step connects with booking creation and status updates.

**Important:** This is a demo payment implementation. No real payment gateway is connected, and no real money is charged.

The backend validates the booking and payment state before updating the records. Payment verification and booking updates are handled together to help prevent inconsistent states during the checkout process.

This allows the booking lifecycle to be tested without requiring a live payment provider.

---

## Technology Stack

The project uses the following technologies:

| Layer | Technology |
|---|---|
| Frontend | Next.js, React |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JSON Web Tokens (JWT) |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git and GitHub |

### Why This Stack?

The frontend and backend are maintained as separate applications within one repository. This keeps the user interface and server-side responsibilities organised while allowing both applications to be deployed independently.

PostgreSQL stores application data, while Prisma provides the database access layer. Express handles API requests and JWT-based authentication is used for protected application functionality.

---

## Application Architecture

BookEase follows a separate frontend and backend architecture.

```mermaid
flowchart TD
    U[Customer / Provider / Admin]
    FE[Next.js Frontend]
    API[Express.js API]
    AUTH[JWT Authentication]
    ORM[Prisma ORM]
    DB[(PostgreSQL Database)]

    U --> FE
    FE --> API
    API --> AUTH
    API --> ORM
    ORM --> DB
```

### Frontend

The frontend is built with Next.js and React. It provides the interfaces for customers, providers, and administrators.

It communicates with the backend through API requests and displays information based on the authenticated user's role.

### Backend

The backend runs on Node.js and Express.js. It handles application requests, authentication, booking operations, payment verification, and other business logic.

### Database

PostgreSQL stores the application's persistent data. Prisma is used to define and access database models and perform database operations.

---

## Repository Structure

BookEase is organised as a monorepo containing separate frontend and backend applications.

```text
BookEase/
│
├── apps/
│   │
│   ├── web/
│   │   └── src/
│   │       └── app/
│   │           ├── customer/
│   │           ├── provider/
│   │           ├── admin/
│   │           ├── login/
│   │           └── signup/
│   │
│   └── api/
│       ├── prisma/
│       ├── src/
│       │   ├── routes/
│       │   ├── middleware/
│       │   └── server.js
│       ├── .env.example
│       └── package.json
│
├── .gitignore
└── README.md
```

*The structure above highlights the main application areas. Individual files and modules may change as the project develops.*

---

## Running the Project Locally

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/harshchandel393-ai/BookEase.git

cd BookEase
```

### 2. Set Up the Backend

```bash
cd apps/api
npm install
```

Create a local `.env` file using the provided example:

```bash
copy .env.example .env
```

Configure the required database connection, authentication secret, and other environment variables in the new `.env` file.

Make sure your local PostgreSQL database is running and the connection details are correct.

Start the backend:

```bash
npm run dev
```

The local backend runs on:

```text
http://localhost:5000
```

### 3. Set Up the Frontend

Open another terminal from the project root:

```bash
cd apps/web
npm install
```

Configure the frontend API URL in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The frontend runs on:

```text
http://localhost:3000
```

### 4. Database Setup

BookEase uses PostgreSQL with Prisma ORM.

Configure the database connection before running the application. For a fresh local database, apply the project's existing Prisma migrations using the appropriate Prisma configuration and scripts.

Do not use production database credentials in a local environment.

---

## Deployment

The live application is deployed using two separate hosting services.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | PostgreSQL hosted for the backend environment |

### Frontend

The Next.js application is deployed on Vercel.

Live URL: https://book-ease-web.vercel.app/

### Backend

The Express.js API is deployed on Render.

API URL: https://bookease-api-qegx.onrender.com

The backend also exposes a health endpoint:

https://bookease-api-qegx.onrender.com/api/health

The health endpoint reports the backend's running status and database connection status.

---

## Screenshots

Screenshots of the application can be added here to show the main workflows.

Suggested screenshots:

| Screen | Description |
|---|---|
| Home Page | Main landing page |
| Service Marketplace | Available services |
| Service Details | Selected service information |
| Booking & Checkout | Appointment selection and demo checkout |
| Customer Dashboard | Customer booking workspace |
| Provider Dashboard | Provider booking management |

Add screenshots to a folder such as `docs/screenshots/` and link them here once they are added to the repository.

Example:

```markdown
![BookEase Home Page](docs/screenshots/home.png)
```

---

## Project Highlights

Some of the important engineering work involved in building BookEase includes:

- Separating frontend and backend applications within a single repository.
- Implementing different workspaces for customer, provider, and administrator roles.
- Connecting booking operations with persistent PostgreSQL records.
- Managing booking and payment states through backend validation.
- Using database transactions for important payment and booking updates.
- Configuring separate deployment environments for the frontend and backend.
- Testing the complete booking lifecycle, from appointment creation to provider completion and customer review.

---

## Current Scope

BookEase is a working full-stack project with a deployed frontend and backend.

The checkout flow currently uses simulated payments. It is intended to demonstrate the application's booking and payment-state workflow, not to process real financial transactions.

The project can be extended with a production payment gateway, additional provider tools, and further platform-management features.

---

## Author

**Harsh Chandel**

B.Tech — Computer Science and Engineering (AI & ML)

- GitHub: https://github.com/harshchandel393-ai
- LinkedIn: https://www.linkedin.com/in/harsh-chandel-7a8b85334/

---

*Built as a full-stack service-booking project, with a focus on practical workflows, backend logic, and a working deployment.*
