# AI Support Platform - Angular 19 Frontend

Modern, responsive frontend for the AI-Powered Customer Support Automation Platform.

## 🚀 Features

- **Authentication** - Login, Register, Password Reset
- **Dashboard** - Real-time metrics and analytics
- **Ticket Management** - Create, view, and manage tickets
- **Real-Time Chat** - WebSocket-powered live chat
- **AI Assistant** - Integrated AI chatbot
- **Analytics** - Comprehensive reporting and insights
- **Responsive Design** - Mobile-first approach
- **Material Design** - Angular Material UI components

## 🏗️ Architecture

```
src/
├── app/
│   ├── core/              # Singleton services, guards, interceptors
│   │   ├── services/      # API, Auth, WebSocket services
│   │   ├── guards/        # Route guards
│   │   ├── interceptors/  # HTTP interceptors
│   │   └── models/        # TypeScript interfaces
│   ├── shared/            # Shared components, pipes, directives
│   │   ├── components/    # Reusable components
│   │   ├── pipes/         # Custom pipes
│   │   └── directives/    # Custom directives
│   ├── features/          # Feature modules
│   │   ├── auth/          # Authentication
│   │   ├── dashboard/     # Dashboard
│   │   ├── tickets/       # Ticket management
│   │   ├── chat/          # Real-time chat
│   │   └── analytics/     # Analytics & reporting
│   ├── layouts/           # Layout components
│   └── app.component.ts   # Root component
├── assets/                # Static assets
├── environments/          # Environment configs
└── styles/                # Global styles
```

## 📋 Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Angular CLI 19

## 🛠️ Installation

```bash
# Install dependencies
npm install

# Install Angular CLI globally
npm install -g @angular/cli@19

# Start development server
npm start

# Access at http://localhost:4200
```

## 🚀 Development

```bash
# Start dev server
ng serve

# Start with proxy to backend
ng serve --proxy-config proxy.conf.json

# Build for production
ng build --configuration production

# Run tests
ng test

# Run linting
ng lint
```

## 🔧 Configuration

### Environment Variables

Edit `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api/v1',
  wsUrl: 'http://localhost:3000',
};
```

### Proxy Configuration

Create `proxy.conf.json`:

```json
{
  "/api": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true
  },
  "/socket.io": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true,
    "ws": true
  }
}
```

## 🎨 UI Components

### Angular Material

- **Buttons** - Primary, Accent, Warn variants
- **Forms** - Input, Select, Checkbox, Radio
- **Navigation** - Toolbar, Sidenav, Tabs
- **Layout** - Grid, Card, Expansion panels
- **Data Tables** - Sortable, filterable tables
- **Dialogs** - Modal dialogs
- **Snackbar** - Toast notifications
- **Progress** - Spinners, progress bars

### Custom Components

- **Ticket Card** - Display ticket summary
- **Chat Window** - Real-time chat interface
- **Analytics Chart** - Data visualization
- **AI Assistant** - Chatbot interface
- **User Avatar** - Profile pictures
- **Status Badge** - Visual status indicators

## 📱 Responsive Design

- **Mobile**: < 600px
- **Tablet**: 600px - 960px
- **Desktop**: > 960px

All components are fully responsive using Angular Flex Layout and CSS Grid.

## 🔐 Authentication Flow

1. User enters credentials
2. Frontend calls `/api/v1/auth/login`
3. Backend returns JWT tokens
4. Tokens stored in localStorage
5. HTTP Interceptor adds token to requests
6. Auth Guard protects routes

## 💬 WebSocket Integration

```typescript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: { token: this.authService.getToken() }
});

socket.on('connected', (data) => {
  console.log('Connected:', data);
});

socket.emit('join-ticket', { ticketId });
```

## 📊 State Management

Using NgRx for state management:

```typescript
// Actions
export const loadTickets = createAction('[Tickets] Load Tickets');
export const loadTicketsSuccess = createAction(
  '[Tickets] Load Tickets Success',
  props<{ tickets: Ticket[] }>()
);

// Reducers
export const ticketsReducer = createReducer(
  initialState,
  on(loadTicketsSuccess, (state, { tickets }) => ({ ...state, tickets }))
);

// Effects
loadTickets$ = createEffect(() =>
  this.actions$.pipe(
    ofType(loadTickets),
    switchMap(() => this.ticketService.getTickets()),
    map(tickets => loadTicketsSuccess({ tickets }))
  )
);
```

## 🧪 Testing

```bash
# Unit tests
ng test

# E2E tests
ng e2e

# Coverage report
ng test --code-coverage
```

## 📦 Build & Deploy

### Development Build
```bash
ng build
```

### Production Build
```bash
ng build --configuration production --optimization --aot
```

### Deploy to S3
```bash
aws s3 sync dist/frontend s3://your-bucket-name
aws cloudfront create-invalidation --distribution-id YOUR_ID --paths "/*"
```

## 🎯 Key Features

### Dashboard
- Real-time metrics
- Ticket statistics
- AI performance graphs
- Agent activity feed

### Tickets
- Create new tickets
- View ticket list
- Filter and search
- Update status
- Add messages
- AI auto-classification

### Chat
- Real-time messaging
- Typing indicators
- Online presence
- AI assistant integration
- File attachments
- Message history

### Analytics
- Dashboard overview
- Ticket trends
- Agent performance
- AI effectiveness
- Customer satisfaction
- Custom reports

## 🔗 API Integration

All API calls go through service layer:

```typescript
@Injectable()
export class TicketService {
  constructor(private http: HttpClient) {}

  getTickets(): Observable<Ticket[]> {
    return this.http.get<Ticket[]>(`${environment.apiUrl}/tickets`);
  }

  createTicket(ticket: CreateTicketDto): Observable<Ticket> {
    return this.http.post<Ticket>(`${environment.apiUrl}/tickets`, ticket);
  }
}
```

## 🎨 Theming

Custom Angular Material theme:

```scss
@use '@angular/material' as mat;

$custom-primary: mat.define-palette(mat.$indigo-palette);
$custom-accent: mat.define-palette(mat.$pink-palette);
$custom-warn: mat.define-palette(mat.$red-palette);

$custom-theme: mat.define-light-theme((
  color: (
    primary: $custom-primary,
    accent: $custom-accent,
    warn: $custom-warn,
  )
));

@include mat.all-component-themes($custom-theme);
```

## 📝 Code Style

- Follow Angular Style Guide
- Use TypeScript strict mode
- ESLint + Prettier
- Conventional Commits

## 🤝 Contributing

1. Create feature branch
2. Make changes
3. Run tests
4. Submit PR

## 📄 License

MIT License

---

**Built with Angular 19 • Material Design • Real-time WebSocket • State Management**

