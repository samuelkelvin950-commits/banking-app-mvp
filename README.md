# Banking Application MVP

A real banking application with essential financial services built with modern web technologies.

## Features

### Core Features
- User registration and login with 2FA
- Account management (Checking, Savings, Money Market)
- Fund transfers between accounts and P2P transfers
- Bill payments to registered merchants
- Transaction history and statements
- Dashboard with account overview
- Real-time notifications

## Tech Stack

- **Frontend**: React.js, TailwindCSS
- **Backend**: Node.js/Express
- **Database**: PostgreSQL
- **Authentication**: JWT
- **Payment Processing**: Stripe API
- **Deployment**: Docker, AWS

## Project Structure

```
banking-app-mvp/
├── frontend/           # React frontend application
├── backend/            # Node.js/Express backend
├── database/           # Database migrations and seeds
├── docker-compose.yml  # Docker configuration
├── .env.example        # Environment variables template
└── README.md           # This file
```

## Getting Started

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- Docker & Docker Compose

### Installation

1. Clone the repository
```bash
git clone https://github.com/samuelkelvin950-commits/banking-app-mvp.git
cd banking-app-mvp
```

2. Copy environment variables
```bash
cp .env.example .env
```

3. Start with Docker Compose
```bash
docker-compose up -d
```

4. Run migrations
```bash
docker-compose exec backend npm run migrate
```

5. Access the application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Database: localhost:5432

## API Documentation

See `backend/docs/API.md` for detailed API endpoints.

## Security

- JWT-based authentication
- Password hashing with bcrypt
- End-to-end encryption for sensitive data
- HTTPS/TLS in production
- Rate limiting on API endpoints
- Input validation and sanitization

## License

MIT
