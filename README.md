# ❤️ MyHeart — Système de Gestion des Soins de Santé
### Architecture Microservices · SOA · Docker

---

## Architecture complète

```
┌────────────────────────────────────────────────────────────────────────────┐
│                         FRONTEND  React.js  :3080                          │
└──────────────────────────────────┬─────────────────────────────────────────┘
                                   │  HTTP
┌──────────────────────────────────▼─────────────────────────────────────────┐
│                   API GATEWAY  Node.js/Express  :8080                       │
│            ✓ JWT Authentication  ✓ Routing  ✓ Header forwarding            │
└───┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────────────────────┘
    │      │      │      │      │      │      │      │
    ▼      ▼      ▼      ▼      ▼      ▼      ▼      ▼
  Auth  Patient  Appt  Billing  Lab  Records Pharma Notif
  :3000  :3001  :3002  :3003  :3004  :3005  :3006  :3007
    │      │      │      │      │      │      │      │
    ▼      ▼      ▼      ▼      ▼      ▼      ▼      ▼
  PgSQL  PgSQL  PgSQL  PgSQL MongoDB  PgSQL  PgSQL  PgSQL
```

---

## Microservices

| # | Service                 | Port | Tech           | Base de données | Responsabilité                         |
|---|-------------------------|------|----------------|-----------------|----------------------------------------|
| 0 | **API Gateway**         | 8080 | Node.js/Express | —              | Point d'entrée unique, JWT, proxy      |
| 1 | **Auth Service**        | 3000 | Node.js/Express | PostgreSQL     | Inscription, connexion, JWT            |
| 2 | **Patient Service**     | 3001 | Node.js/Express | PostgreSQL     | Dossiers patients, CRUD                |
| 3 | **Appointment Service** | 3002 | Node.js/Express | PostgreSQL     | Rendez-vous, communication inter-services |
| 4 | **Billing Service**     | 3003 | Node.js/Express | PostgreSQL     | Factures, paiements, statistiques      |
| 5 | **Laboratory Service**  | 3004 | Python/FastAPI  | MongoDB        | Rapports d'analyse, NoSQL              |
| 6 | **Medical Records**     | 3005 | Node.js/Express | PostgreSQL     | Dossiers médicaux, diagnostics         |
| 7 | **Pharmacy Service**    | 3006 | Node.js/Express | PostgreSQL     | Prescriptions, inventaire              |
| 8 | **Notification Service**| 3007 | Node.js/Express | PostgreSQL     | Alertes, messages système              |

---