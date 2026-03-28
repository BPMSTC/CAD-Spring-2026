# Angular IMDB API Training Example

This solution contains two components that work together to demonstrate API consumption and error handling in a modern Angular application:

1. **`imdb-training-app/`** - An Angular 17+ client application using Standalone Components, the new control flow syntax (`@if`, `@for`), and async/await with RxJS streams converted to Promises for clear `try...catch` logic.
2. **`logger-backend/`** - A mini Node.js backend using Express that provides an endpoint for the Angular application to POST errors to, fulfilling the requirement of writing errors to a local flat file (`logs/error.log`).

## How to Set It Up

1. Open a terminal and navigate to `%projectRoot%\logger-backend`. Run `npm install` followed by `npm start`.
   - *This will run the mock backend that writes your flat file errors on Port 3000.*
2. Open `imdb-training-app/src/environments/environment.ts` and `.development.ts` and paste your actual RapidAPI Key in `rapidApiKey`. (These files are already added to `.gitignore`).
3. Open a second terminal, navigate into `%projectRoot%\imdb-training-app`, and run `npm start` (or `ng serve -o`).

## How to use this for training

To teach students the `try...catch` functionality combined with the logger pattern:

1. Have them review `src/app/services/imdb.service.ts`. Point out how `lastValueFrom` bridges HttpClient Observables natively to Promises. This ensures execution suspends at the `await` statement.
2. If `await` fails (e.g. they typed in the wrong API key, or disconnected from wi-fi), execution drops into the `catch` block.
3. In the `catch` block, it calls the `LoggerService`, which POSTS to the local Node Backend.
4. Have the students break their API key on purpose to test the exception handling! They will see the UI gracefully fail showing a validation message, and they will see a new entry appear inside `logger-backend/logs/error.log`!
