# Government Administration Portal

A comprehensive web application for managing government services, citizen data, and administrative tasks.

## Tech Stack

- **Frontend Framework**: React 18 with TypeScript
- **Meta-Framework**: Remix.js
- **Styling**: Tailwind CSS
- **Form Management**: React Hook Form with Zod validation
- **Testing**: Jest for unit tests, Cypress for E2E tests

## Features

- Domain-driven architecture
- Modular design with component sharing
- Type-safe API client with versioning
- Comprehensive testing setup (unit, integration, E2E)
- Environment-based configuration
- Responsive UI with admin dashboard

## Project Structure

The project follows a domain-driven design approach:

```
app/
├── api/                # API clients for different domains
│   ├── auth/
│   ├── citizens/
│   ├── configurations/
│   └── shared/
├── components/         # UI components (grouped by domain)
│   ├── auth/
│   ├── citizens/
│   ├── configurations/
│   ├── forms/
│   ├── layout/
│   └── ui/
├── context/            # React context providers
│   └── auth/
├── hooks/              # Custom React hooks
│   ├── citizens/
│   ├── configurations/
│   └── useApiQuery.ts
├── lib/                # Utility libraries
│   └── utils.ts
├── routes/             # Remix route modules
│   ├── admin.config.*
│   ├── admin.roles.*
│   ├── admin.users.*
│   ├── citizens.*
│   ├── forgot-password/
│   ├── login/
│   ├── profile.settings/
│   ├── reset-password/
│   └── unauthorized/
├── shared/             # Shared utilities and constants
│   ├── constants.ts
│   ├── env.ts
│   ├── middleware.ts
│   └── validationSchema.ts
├── styles/             # Global styles
│   └── app.css
├── types/              # TypeScript types
│   ├── api/
│   ├── auth/
│   ├── citizens/
│   └── configuration/
├── utils/              # Utility functions
│   ├── createForm.ts
│   ├── migrationGuide.ts
│   ├── permissionUtils.tsx
│   ├── storageUtils.ts
│   └── styleUtils.ts
├── entry.client.tsx    # Remix client entry
├── entry.server.tsx    # Remix server entry
├── root.tsx            # Root component
├── tailwind.css        # Tailwind base styles
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository

   ```bash
   git clone http://gt.appliedline.com/appliedline/onestop/administration_portal.git
   cd administration_portal
   ```

2. Install dependencies

   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`

   ```bash
   cp .env.example .env
   ```

4. Start the development server
   ```bash
   npm run dev
   ```

The application will be available at http://localhost:5173.

## Development Workflow

### Development Server

```bash
npm run dev
```

### Type Checking

```bash
npm run typecheck
```

### Linting

```bash
npm run lint
```

### Testing

Run unit tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate test coverage:

```bash
npm run test:coverage
```

Run end-to-end tests:

```bash
npm run test:e2e
```

Open Cypress test runner:

```bash
npm run test:e2e:open
```

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

## Deployment

The application can be deployed as a single monolithic application or as separate domains depending on the needs of your organization.

### Monolithic Deployment

Build and deploy the entire application to a single server.

Each domain can be deployed to separate servers while sharing common components and utilities.

## Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Write tests for your changes
4. Run tests and make sure they pass
5. Submit a pull request
