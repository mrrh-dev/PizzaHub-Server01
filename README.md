# PizzaHub Server (NestJS)

Backend API for the PizzaHub platform, refactored from a single Express file into a modular NestJS application. MongoDB, Better Auth JWT verification and Stripe subscriptions are unchanged.

## Setup

```bash
npm install
cp .env.example .env   # fill in the values
npm run start:dev      # development
npm run build          # compile to dist/
npm run start:prod     # run the compiled app
```

## Environment variables

| Variable                | Default                 | Description                                             |
| ----------------------- | ----------------------- | ------------------------------------------------------- |
| `PORT`                  | `5000`                  | HTTP port                                               |
| `MONGODB_URI`           | required                | MongoDB connection string                               |
| `MONGODB_DB`            | `pizza_hub`             | Database name                                           |
| `BETTER_AUTH_URL`       | `http://localhost:3000` | Better Auth URL (JWT issuer/audience and JWKS location) |
| `STRIPE_SECRET_KEY`     | required                | Stripe secret key                                       |
| `STRIPE_WEBHOOK_SECRET` | required                | Stripe webhook signing secret                           |

## Project structure

```
src/
├── main.ts                       # Bootstrap, CORS, global error filter, raw body support
├── app.module.ts                 # Root module
├── app.controller.ts             # GET / and GET /api/health
├── config/                       # Typed environment configuration
├── common/
│   ├── constants.ts              # Categories, statuses, roles, limits
│   ├── exceptions/               # ApiException -> { error, code? }
│   ├── filters/                  # Global exception filter (404 / 500 contract)
│   └── utils/                    # Validation and shared helpers
├── database/
│   ├── mongodb.service.ts        # Connection + indexes
│   ├── aggregation.ts            # Shared pipelines (vendor lookup, order lookups)
│   ├── documents/                # Collection document types
│   └── repositories/             # Collection data access
└── modules/
    ├── auth/                     # Better Auth JWT verification, guards, @Roles
    ├── profile/                  # GET/PATCH /api/me
    ├── menu/                     # Public menu, featured, locations, stats, item details
    ├── orders/                   # Customer orders and customer overview
    ├── vendor/                   # Overview, items, orders, subscription
    ├── admin/                    # Overview, users, menu items, transactions
    └── stripe/                   # Stripe client, premium helpers, webhook
```

## API

All routes, methods, payloads, query parameters, status codes and JSON shapes match the original Express API.

| Group               | Endpoints                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Health              | `GET /`, `GET /api/health`                                                                                                             |
| Profile             | `GET /api/me`, `PATCH /api/me`                                                                                                         |
| Public menu         | `GET /api/menu`, `GET /api/menu/featured`, `GET /api/menu/locations`, `GET /api/stats`, `GET /api/menu/:id`                            |
| Customer            | `POST /api/orders`, `GET /api/orders/mine`, `PATCH /api/orders/:id/cancel`, `GET /api/customer/overview`                               |
| Vendor              | `GET /api/vendor/overview`, `GET/POST /api/vendor/items`, `PATCH /api/vendor/items/:id`, `PATCH /api/vendor/items/:id/availability`, `DELETE /api/vendor/items/:id`, `GET /api/vendor/orders`, `PATCH /api/vendor/orders/:id` |
| Vendor subscription | `GET /api/vendor/subscription`, `POST /api/vendor/subscription/confirm`, `POST /api/vendor/subscription/checkout`, `POST /api/vendor/subscription/cancel`, `POST /api/vendor/subscription/resume` |
| Admin               | `GET /api/admin/overview`, `GET /api/admin/users`, `GET /api/admin/users/:id`, `PATCH /api/admin/users/:id/block`, `GET /api/admin/menu-items`, `PATCH /api/admin/menu-items/:id/status`, `DELETE /api/admin/menu-items/:id`, `GET /api/admin/transactions` |
| Webhook             | `POST /api/webhooks/stripe`                                                                                                            |

## Setting an admin

There is no signup or profile option for admin access. Promote an existing user (who has already signed up through Better Auth) with:

```bash
npm run make-admin -- user@example.com
```

You can also pass the user's `_id`. The script reads `MONGODB_URI` and `MONGODB_DB` from `.env` (or the environment) and sets `role: "admin"` on the `user` collection. The role is read from the database on every request, so no new token is needed.

## Notes

- Requests are authenticated with `Authorization: Bearer <token>` issued by Better Auth. Roles always come from the database.
- Request validation is performed explicitly in services to keep the original error messages and status codes; DTOs document the payloads.
- Errors use the original shape: `{ "error": "..." }` or `{ "error": "...", "code": "..." }`.
- `POST /api/webhooks/stripe` uses the raw request body to verify Stripe signatures.
