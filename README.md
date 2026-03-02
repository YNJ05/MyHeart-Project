# MyHeart - Healthcare Management System

## 📋 Table of Contents
1. [What is MyHeart?](#what-is-myheart)
2. [Architecture](#architecture)
3. [Key Features](#key-features)
4. [Getting Started](#getting-started)
5. [API Testing with Postman](#api-testing-with-postman)
6. [Database Access](#database-access)
7. [Troubleshooting](#troubleshooting)

---

## What is MyHeart?

**MyHeart** is a comprehensive **microservices-based healthcare management system** designed to digitize and automate hospital and medical clinic operations. It provides a complete solution for managing patients, appointments, medical records, pharmacy operations, laboratory tests, billing, and system notifications.

---

## Architecture

The system is built on a **distributed microservices architecture** where each business function is handled by a separate, independently deployable service. External requests communicate through an **API Gateway** which acts as a single entry point, routing requests to the appropriate internal services. The architectural setup is fully orchestrated using Docker Compose.

```text
Frontend (Port 3080)
    ↓
API Gateway (Port 8080)
    ↓
Microservices (Ports 3000–3007)
    ↓
Databases (PostgreSQL & MongoDB)
```

```text
┌─────────────────────────────────────────────────────────────┐
│                   FRONTEND — Port 3080                      │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                 API GATEWAY — Port 8080                     │
└────────────────────────┬────────────────────────────────────┘
                         │
      ┌──────────────────┼──────────────────┐
      ▼                  ▼                  ▼
┌────────────┐    ┌────────────┐    ┌────────────┐
│Auth Service│    │Patient Svc │    │Appointment │
│ Port 3000  │    │ Port 3001  │    │ Port 3002  │
│ PostgreSQL │    │ PostgreSQL │    │ PostgreSQL │
└────────────┘    └────────────┘    └────────────┘

┌────────────┐    ┌────────────┐    ┌────────────┐
│  Billing   │    │ Laboratory │    │ Med Records│
│ Port 3003  │    │ Port 3004  │    │ Port 3005  │
│ PostgreSQL │    │   MongoDB  │    │ PostgreSQL │
└────────────┘    └────────────┘    └────────────┘

┌────────────┐    ┌────────────┐
│  Pharmacy  │    │Notification│
│ Port 3006  │    │ Port 3007  │
│ PostgreSQL │    │ PostgreSQL │
└────────────┘    └────────────┘
```

### Microservices Summary

| Service | Port | Database | Responsibility |
|---------|------|----------|----------------|
| **Auth Service** | 3000 | PostgreSQL (`auth_db`) | Authentication, Authorization, & JWT Token Generation |
| **Patient Service** | 3001 | PostgreSQL (`patients_db`) | Core patient profiles and demographic data |
| **Appointment Service** | 3002 | PostgreSQL (`appointments_db`) | Scheduling appointments & conflict management |
| **Billing Service** | 3003 | PostgreSQL (`billing_db`) | Invoices, payments, and financial transactions |
| **Laboratory Service** | 3004 | MongoDB | Lab tests, unstructured lab results, and reports |
| **Medical Records Service** | 3005 | PostgreSQL (`records_db`) | Patient medical history and consultation notes |
| **Pharmacy Service** | 3006 | PostgreSQL (`pharmacy_db`) | Managing prescriptions and drug allocations |
| **Notification Service**| 3007 | PostgreSQL (`notification_db`) | Abstracting email/SMS notifications |

---

## Key Features

- **Microservices Deployment** — Fully containerized using Docker and Docker Compose.
- **Independent Databases** — Follows the "Database-per-service" pattern preventing cross-domain coupling.
- **Patient Management** — Create and maintain patient profiles, track medical history.
- **Appointment Scheduling** — Schedule appointments with automated status tracking.
- **Medical Records** — Digital storage of consultation notes and diagnoses.
- **Pharmacy & Prescriptions** — Issue prescriptions, track pharmacy workflows.
- **Laboratory Service** — Request lab tests and handle dynamic results using schema-less MongoDB.
- **Billing & Payments** — Process and generate patient invoices automatically.
- **Notifications** — Seamlessly communicate events internally to abstract messaging logic.
- **Authentication & Security** — JWT-based authentication ensuring safe internal data propagation.

---

## Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (if running the UI or services natively)

### Run the System

To build and start all microservices, databases, the API Gateway, and the Frontend simultaneously, simply use docker-compose:

```bash
# Start all containers in detached mode
docker-compose up --build -d

# Verify all containers are running and healthy
docker-compose ps
```

The application environment will be available at:
- **Frontend Portal**: `http://localhost:3080`
- **Main API Gateway**: `http://localhost:8080`

---

## API Testing with Postman

A comprehensive ready-to-import Postman collection is included in the root directory: **`MyHeart_Postman_Collection.json`**. 

### How to Import
1. Open **Postman**
2. Click **Import** in the top navigation.
3. Drag and drop `MyHeart_Postman_Collection.json` into the prompt.
4. Click **Import**.

### Base Environments and Ports
Due to recent architectural updates, please ensure that your targets in Postman point either directly to the unified **API Gateway (Port 8080)** or independently to the distinct exposed service ports:
- Auth: `http://localhost:3000`
- Patient: `http://localhost:3001`
- Appointment: `http://localhost:3002`
- Billing: `http://localhost:3003`
- Laboratory: `http://localhost:3004`
- Records: `http://localhost:3005`
- Pharmacy: `http://localhost:3006`
- Notification: `http://localhost:3007`

---

## Database Access

Each service is completely isolated with its own dedicated relational or NoSQL database. 
All databases are configured in `docker-compose.yml` with the following default credentials ensuring smooth developer velocity:
- **Username:** `admin`
- **Password:** `password`

### PostgreSQL
To connect to any specific PostgreSQL instance, use the CLI via docker:
```bash
# Connect to the auth database container
docker exec -it postgres-auth psql -U admin -d auth_db

# Available Databases: 
# auth_db, patients_db, appointments_db, billing_db, records_db, pharmacy_db, notification_db
```

### MongoDB
```bash
# Connect to MongoDB tailored for the Laboratory service
docker exec -it mongodb mongosh "mongodb://admin:password@localhost:27017"
```

---

## Troubleshooting

- **Containers failing to start:** Ensure that ports `3000-3007`, `3080`, or `8080` are generally available on your host machine and not occupied by other projects.
- **Database Connection Issues on Boot:** The backend microservices strictly rely on Docker Healthchecks (`pg_isready` and `mongosh ping`) to wait until databases are booted before bootstrapping the API layer. If a service container crashes on cold-start, Docker will gracefully auto-restart it, or alternatively, re-run `docker-compose up -d`.

---

## ✨ Key Achievements

✅ **8 Decoupled Microservices** natively connected to an API Gateway and Frontend App  
✅ **Database-per-service pattern**: Independent PostgreSQL databases & MongoDB implementation  
✅ **Resilient Application Lifecycle Hooks**: Proper docker-compose `healthcheck` sequences  
✅ **JWT Authentication** providing endpoint security  
✅ **Complete Node/Tech-stack Containerization** guaranteeing consistent local environments
