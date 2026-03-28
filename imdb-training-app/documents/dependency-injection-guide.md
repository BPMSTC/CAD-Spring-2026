# Dependency Injection, Abstract Classes, and the Strategy Pattern

## A Beginner's Guide to the Architecture of `app.config.ts`, `movie-data-source.ts`, and `imdb-mcp.service.ts`

---

## What is Dependency Injection?

Imagine you're building a house. You need electricity. There are two ways to get it:

**Way 1: Hard-wire everything yourself**
```javascript
// Component creates its own power source
export class MovieSearchComponent {
  private imdbService = new ImdbService();  // Hard-coded!
}
```
Problems:
- You can't easily switch to a different power source (solar vs grid)
- Testing is hard -- you can't "unplug" the real service and plug in a fake one
- Changing one thing requires changing many files

**Way 2: The house receives power through a standard outlet**
```javascript
// Component receives its power source
export class MovieSearchComponent {
  constructor(private imdbService: MovieDataSource) {}  // Injected!
}
```
Benefits:
- The component doesn't know WHERE the power comes from
- You can plug in any source that fits the outlet
- Testing: plug in a fake/mock service
- Production: plug in the real service

**Dependency Injection (DI)** is the "outlet" system. Angular manages a registry of services and "injects" them where needed.

---

## The Three Key Players

### File 1: `movie-data-source.ts` -- The Contract (Abstract Class)

```typescript
export abstract class MovieDataSource {
  abstract searchMovies(query: string): Promise<any[]>;
  abstract getTopMovies(): Promise<any[]>;
  abstract searchByGenre(genre: string): Promise<any>;
}
```

**What is this?**

Think of `MovieDataSource` like a **job description**:
- "Any class that wants to be a MovieDataSource MUST be able to:
  - Search for movies by query
  - Get the top/popular movies
  - Search movies by genre"

**Abstract Class vs Interface**

In TypeScript, there are two ways to define a contract:

| Feature | Interface | Abstract Class |
|---------|-----------|----------------|
| Syntax | `interface MovieDataSource {...}` | `abstract class MovieDataSource {...}` |
| Can have method implementations? | ❌ No | ✅ Yes (but we don't use them here) |
| Exists at runtime? | ❌ No (erased) | ✅ Yes |
| Angular DI can inject it? | ❌ No | ✅ Yes! |

**Why we use Abstract Class here:**

Angular's DI system needs something that **exists at runtime** to use as a "token." Interfaces disappear after compilation (they're only for type-checking). Abstract classes are real objects that Angular can reference.

Think of it this way:
- **Interface** = A blueprint that only the architect sees (blueprint gets thrown away after building)
- **Abstract Class** = A mold that the factory can actually use to stamp out parts

---

### File 2: `imdb-mcp.service.ts` -- One Implementation

```typescript
@Injectable()
export class ImdbMcpService extends MovieDataSource {
  private bridgeUrl = 'http://localhost:3001/api/mcp';

  constructor(
    private http: HttpClient,
    private logger: LoggerService
  ) {
    super();  // Call the parent's constructor
  }

  async searchMovies(query: string): Promise<any[]> {
    // Implementation: Call the MCP bridge
    const url = `${this.bridgeUrl}/search?query=${encodeURIComponent(query)}`;
    const response = await lastValueFrom(this.http.get<any[]>(url));
    return response;
  }
  // ... other methods
}
```

**What is this?**

This is a **concrete implementation** of the contract. It's like saying:
> "I promise to fulfill the MovieDataSource job description. Here's HOW I'll do it: I'll call the MCP bridge on port 3001."

**Key parts:**
1. `extends MovieDataSource` -- "I am fulfilling the contract"
2. `@Injectable()` -- "Angular, you can create instances of me"
3. `constructor(...)` -- "I need HttpClient and LoggerService to work"
4. Method implementations -- "Here's exactly how I fetch data"

**extends vs implements:**

```typescript
// extends = "I AM a type of [parent], and I inherit from it"
class ImdbMcpService extends MovieDataSource { }

// implements = "I fulfill the interface contract" (only for interfaces)
class ImdbMcpService implements SomeInterface { }
```

With `extends`, you get:
- The parent class's type signature
- Can call `super()` to access parent methods
- Angular can use the parent class as a DI token

---

### File 3: `app.config.ts` -- The Wiring Diagram

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    // ... other providers ...
    
    // The Magic Line:
    { provide: MovieDataSource, useClass: ImdbMcpService },
    // { provide: MovieDataSource, useClass: ImdbService },  // Alternative!
  ]
};
```

**What is this?**

This is the **electrical panel** of your application. It says:
> "Whenever anyone asks for a `MovieDataSource`, give them an `ImdbMcpService`"

It's the bridge between the contract and the implementation.

---

## Visual Diagram: How It All Connects

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ANGULAR APPLICATION                              │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              app.config.ts (The Wiring Panel)                │   │
│  │                                                              │   │
│  │   When someone asks for:    Give them:                       │   │
│  │   ─────────────────────    ───────────                       │   │
│  │   MovieDataSource    →     ImdbMcpService  ←── Active now   │   │
│  │   MovieDataSource    →     ImdbService      (commented out)  │   │
│  │                                                              │   │
│  └──────────────────────┬──────────────────────────────────────┘   │
│                         │                                          │
│                         │ "I need a MovieDataSource!"             │
│                         │                                          │
│  ┌──────────────────────▼──────────────────────────────────────┐   │
│  │         MovieSearchComponent (The Consumer)                  │   │
│  │                                                              │   │
│  │   constructor(private imdbService: MovieDataSource) { }      │   │
│  │                    ▲                                         │   │
│  │                    │                                         │   │
│  │   "I don't care WHO you are, just follow the contract!"      │   │
│  │                                                              │   │
│  │   this.imdbService.searchMovies('batman')  ←── Calls method │   │
│  │                                                              │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                         │                                          │
│                         │ "Here's the actual implementation"        │
│                         │                                          │
│  ┌──────────────────────▼──────────────────────────────────────┐   │
│  │           ImdbMcpService (The Provider)                      │   │
│  │                                                              │   │
│  │   extends MovieDataSource                                    │   │
│  │                                                              │   │
│  │   searchMovies() {                                           │   │
│  │     // Calls http://localhost:3001/api/mcp/search             │   │
│  │   }                                                          │   │
│  │                                                              │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                         │                                          │
└─────────────────────────┼──────────────────────────────────────────┘
                          │
                          ▼
              ┌─────────────────────┐
              │   MCP Bridge        │  ←── Port 3001
              │   (Express server)  │
              └─────────────────────┘
                          │
                          ▼
              ┌─────────────────────┐
              │   RapidAPI IMDB     │
              └─────────────────────┘
```

---

## The Strategy Pattern: Swappable Implementations

This architecture implements the **Strategy Pattern** -- a behavioral design pattern that lets you define a family of algorithms, put each in a separate class, and make them interchangeable.

**Real-world analogy:**

Imagine you're traveling to work:
- **Contract:** "Get to work" (the job description)
- **Strategy 1:** Drive your car (`ImdbService` -- direct API)
- **Strategy 2:** Take the bus (`ImdbMcpService` -- via MCP bridge)
- **Strategy 3:** Ride a bike (some other implementation)

Your calendar app (the component) doesn't care HOW you get to work. It just says "Get to work!" and you pick your strategy in the morning (app.config.ts).

**In code:**

```typescript
// File: app.config.ts
// Strategy A: Direct API (faster, simpler)
{ provide: MovieDataSource, useClass: ImdbService },

// Strategy B: Via MCP (demonstrates protocol integration)
// { provide: MovieDataSource, useClass: ImdbMcpService },
```

**One line swap:** Uncomment one, comment the other. The entire app switches data sources with zero component changes.

---

## Why This Matters for Students

### 1. Testability

You can write a **fake** data source for testing:

```typescript
class FakeMovieDataSource extends MovieDataSource {
  async searchMovies(query: string): Promise<any[]> {
    return [{ title: 'Fake Movie', year: 2024 }];  // Always returns this
  }
  // ... other fake methods
}

// In test config:
{ provide: MovieDataSource, useClass: FakeMovieDataSource }
```

Now your tests run instantly without hitting any real API!

### 2. Maintainability

If RapidAPI changes their endpoint, you only change ONE file (`ImdbService`).

If you want to add a third data source (like caching, or a different API), you:
1. Create a new class `extends MovieDataSource`
2. Change one line in `app.config.ts`
3. Done -- no component changes needed

### 3. Understanding Modern Frameworks

React, Vue, Angular, Spring, ASP.NET -- they ALL use DI. This concept unlocks:
- Services
- Middleware
- Plugins
- Testing with mocks
- Configuration management

---

## Summary Table

| File | Role | Analogy |
|------|------|---------|
| `movie-data-source.ts` | The Contract/Interface | Job description for "movie data fetcher" |
| `imdb-mcp.service.ts` | Implementation A | Employee who fetches via MCP bridge |
| `imdb.service.ts` | Implementation B | Employee who fetches via direct API |
| `app.config.ts` | The Wiring Panel | "When job needed, assign Employee A" |
| Components (search, top-movies) | The Consumers | Managers who say "fetch me movies" |

---

## Key Takeaways

1. **Dependency Injection** = Don't create what you need, ask for what you need
2. **Abstract Class** = A contract that exists at runtime (unlike interfaces)
3. **extends** = "I am a type of parent" (inheritance)
4. **Strategy Pattern** = Swap algorithms/behaviors without changing the code that uses them
5. **Angular's DI** = A registry where you map "tokens" (abstract classes) to "implementations"

The power is in the **separation of concerns**:
- Components decide WHAT they need ("I need movie data")
- The config decides HOW it's provided ("Use the MCP service")
- The services decide the actual implementation details ("Call port 3001")
