# Impact Protocol - Demo Web UI

A comprehensive web application to test and monitor all Impact Protocol services interactively.

## Features

- **Real-time Dashboard**: Monitor health, queue stats, and entity status
- **Registry Management**: View registered entities, queue statistics, and submit messages
- **Service Pages**: 
  - **SMS Service**: Send SMS messages and view delivery logs
  - **IVR Service**: Make voice calls with custom scripts and view call records
  - **Token Service**: Transfer ERC20/ERC777 tokens and view transaction history
- **Application Pages**:
  - **App One - Notifications**: Send SMS and voice notifications
  - **App Two - Payments**: Process payments with token transfers and SMS notifications
- **JSON Viewer**: View raw JSON data for all requests/responses
- **Auto-refresh**: Real-time updates every 2-5 seconds

## Tech Stack

- **Framework**: [TanStack Start](https://tanstack.com/start) - Full-stack React framework
- **Routing**: File-based routing with TanStack Router
- **Data Fetching**: TanStack Query (React Query) with automatic refetching
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/)
- **Type Safety**: TypeScript throughout

## Getting Started

### Prerequisites

All backend services must be running:
- Registry (port 3000)
- SMS Service (port 3001)
- IVR Service (port 3002)
- Token Service (port 3003)
- Application One (port 4001)
- Application Two (port 4002)

### Start All Services

From the repository root:

```bash
# Start all backend services
pnpm dev:all

# In a separate terminal, start the demo UI
pnpm dev:demo
```

Or start individually:

```bash
# Start services
pnpm dev:registry
pnpm dev:sms
pnpm dev:ivr
pnpm dev:token
pnpm dev:app1
pnpm dev:app2

# Start demo UI
pnpm dev:demo
```

The demo app will be available at `http://localhost:5000`.

## Building For Production

```bash
pnpm build
```

## Testing

This project uses [Vitest](https://vitest.dev/) for testing:

```bash
pnpm test
```

## Adding UI Components

Add components using the latest version of [Shadcn](https://ui.shadcn.com/):

```bash
pnpm dlx shadcn@latest add button
```

## Pages

### Dashboard (`/`)
- Overview of all services and applications
- Real-time health monitoring
- Queue statistics
- Quick stats cards
- Tabbed views for services, applications, queue, and raw data

### Registry (`/registry`)
- View all registered entities (services and applications)
- Monitor message queue in real-time
- Submit messages directly to the queue
- See detailed entity information

### SMS Service (`/services/sms`)
- Send SMS messages
- View SMS delivery records
- Monitor service health and statistics

### IVR Service (`/services/ivr`)
- Make voice calls with custom scripts
- View call records and status
- Monitor active calls

### Token Service (`/services/token`)
- Transfer ERC20/ERC777 tokens
- Select blockchain network
- View transfer history with status

### Application One (`/apps/one`)
- Send SMS notifications
- Make voice call notifications
- View request history

### Application Two (`/apps/two`)
- Process complete payments (transfer + SMS)
- Transfer tokens only
- View transaction history

## API Integration

All pages connect to the backend services using the API client in [src/lib/api.ts](src/lib/api.ts):

```typescript
// Example: Send SMS
const result = await smsServiceApi.sendSms('+1234567890', 'Hello!')

// Example: Transfer tokens
const result = await tokenServiceApi.transferTokens(
  '0x...', // to address
  '100',   // amount
  'ERC20', // token type
  'ethereum' // chain
)
```

## Data Refresh Rates

- Health endpoints: 5 seconds
- Queue stats: 2 seconds
- Records/logs: 3 seconds

These can be adjusted in each page component's `refetchInterval` settings.

## Project Structure

```
src/
├── components/
│   ├── ui/              # shadcn components
│   └── JsonViewer.tsx   # JSON data viewer
├── lib/
│   ├── api.ts           # API client for all services
│   └── utils.ts         # Utility functions
└── routes/
    ├── __root.tsx       # Root layout with navigation
    ├── index.tsx        # Dashboard
    ├── registry.tsx     # Registry page
    ├── services/
    │   ├── sms.tsx      # SMS service page
    │   ├── ivr.tsx      # IVR service page
    │   └── token.tsx    # Token service page
    └── apps/
        ├── one.tsx      # Application 1 page
        └── two.tsx      # Application 2 page
```

## Troubleshooting

### Services not connecting
- Ensure all backend services are running
- Check that ports are not already in use
- Verify CORS is enabled on all services

### Data not refreshing
- Check browser console for errors
- Verify service health endpoints are responding
- Check network tab for failed requests

### Build errors
- Run `pnpm install` to ensure all dependencies are installed
- Clear `.turbo` cache: `rm -rf .turbo`
- Restart the dev server

## Routing
This project uses [TanStack Router](https://tanstack.com/router). The initial setup is a file based router. Which means that the routes are managed as files in `src/routes`.

### Adding A Route

To add a new route to your application just add another a new file in the `./src/routes` directory.

TanStack will automatically generate the content of the route file for you.

Now that you have two routes you can use a `Link` component to navigate between them.

### Adding Links

To use SPA (Single Page Application) navigation you will need to import the `Link` component from `@tanstack/react-router`.

```tsx
import { Link } from "@tanstack/react-router";
```

Then anywhere in your JSX you can use it like so:

```tsx
<Link to="/about">About</Link>
```

This will create a link that will navigate to the `/about` route.

More information on the `Link` component can be found in the [Link documentation](https://tanstack.com/router/v1/docs/framework/react/api/router/linkComponent).

### Using A Layout

In the File Based Routing setup the layout is located in `src/routes/__root.tsx`. Anything you add to the root route will appear in all the routes. The route content will appear in the JSX where you use the `<Outlet />` component.

Here is an example layout that includes a header:

```tsx
import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'

import { Link } from "@tanstack/react-router";

export const Route = createRootRoute({
  component: () => (
    <>
      <header>
        <nav>
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
        </nav>
      </header>
      <Outlet />
      <TanStackRouterDevtools />
    </>
  ),
})
```

The `<TanStackRouterDevtools />` component is not required so you can remove it if you don't want it in your layout.

More information on layouts can be found in the [Layouts documentation](https://tanstack.com/router/latest/docs/framework/react/guide/routing-concepts#layouts).


## Data Fetching

There are multiple ways to fetch data in your application. You can use TanStack Query to fetch data from a server. But you can also use the `loader` functionality built into TanStack Router to load the data for a route before it's rendered.

For example:

```tsx
const peopleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/people",
  loader: async () => {
    const response = await fetch("https://swapi.dev/api/people");
    return response.json() as Promise<{
      results: {
        name: string;
      }[];
    }>;
  },
  component: () => {
    const data = peopleRoute.useLoaderData();
    return (
      <ul>
        {data.results.map((person) => (
          <li key={person.name}>{person.name}</li>
        ))}
      </ul>
    );
  },
});
```

Loaders simplify your data fetching logic dramatically. Check out more information in the [Loader documentation](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#loader-parameters).

### React-Query

React-Query is an excellent addition or alternative to route loading and integrating it into you application is a breeze.

First add your dependencies:

```bash
pnpm add @tanstack/react-query @tanstack/react-query-devtools
```

Next we'll need to create a query client and provider. We recommend putting those in `main.tsx`.

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// ...

const queryClient = new QueryClient();

// ...

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);

  root.render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
```

You can also add TanStack Query Devtools to the root route (optional).

```tsx
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

const rootRoute = createRootRoute({
  component: () => (
    <>
      <Outlet />
      <ReactQueryDevtools buttonPosition="top-right" />
      <TanStackRouterDevtools />
    </>
  ),
});
```

Now you can use `useQuery` to fetch your data.

```tsx
import { useQuery } from "@tanstack/react-query";

import "./App.css";

function App() {
  const { data } = useQuery({
    queryKey: ["people"],
    queryFn: () =>
      fetch("https://swapi.dev/api/people")
        .then((res) => res.json())
        .then((data) => data.results as { name: string }[]),
    initialData: [],
  });

  return (
    <div>
      <ul>
        {data.map((person) => (
          <li key={person.name}>{person.name}</li>
        ))}
      </ul>
    </div>
  );
}

export default App;
```

You can find out everything you need to know on how to use React-Query in the [React-Query documentation](https://tanstack.com/query/latest/docs/framework/react/overview).

## State Management

Another common requirement for React applications is state management. There are many options for state management in React. TanStack Store provides a great starting point for your project.

First you need to add TanStack Store as a dependency:

```bash
pnpm add @tanstack/store
```

Now let's create a simple counter in the `src/App.tsx` file as a demonstration.

```tsx
import { useStore } from "@tanstack/react-store";
import { Store } from "@tanstack/store";
import "./App.css";

const countStore = new Store(0);

function App() {
  const count = useStore(countStore);
  return (
    <div>
      <button onClick={() => countStore.setState((n) => n + 1)}>
        Increment - {count}
      </button>
    </div>
  );
}

export default App;
```

One of the many nice features of TanStack Store is the ability to derive state from other state. That derived state will update when the base state updates.

Let's check this out by doubling the count using derived state.

```tsx
import { useStore } from "@tanstack/react-store";
import { Store, Derived } from "@tanstack/store";
import "./App.css";

const countStore = new Store(0);

const doubledStore = new Derived({
  fn: () => countStore.state * 2,
  deps: [countStore],
});
doubledStore.mount();

function App() {
  const count = useStore(countStore);
  const doubledCount = useStore(doubledStore);

  return (
    <div>
      <button onClick={() => countStore.setState((n) => n + 1)}>
        Increment - {count}
      </button>
      <div>Doubled - {doubledCount}</div>
    </div>
  );
}

export default App;
```

We use the `Derived` class to create a new store that is derived from another store. The `Derived` class has a `mount` method that will start the derived store updating.

Once we've created the derived store we can use it in the `App` component just like we would any other store using the `useStore` hook.

You can find out everything you need to know on how to use TanStack Store in the [TanStack Store documentation](https://tanstack.com/store/latest).

# Demo files

Files prefixed with `demo` can be safely deleted. They are there to provide a starting point for you to play around with the features you've installed.

# Learn More

You can learn more about all of the offerings from TanStack in the [TanStack documentation](https://tanstack.com).
