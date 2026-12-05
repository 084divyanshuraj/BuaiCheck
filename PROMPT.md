## Prompt 1
Read PRD.md, ARCHITECTURE.md and RULES.md fully, then build the whole app in one go. I am solo with a hard deadline, so keep it simple and working, and do not add features outside the PRD.

Order: (1) scaffold with Express server and /api/health, (2) assess() pure function with tests for every rule and boundary, (3) all screens with Load sample, (4) Sowing Card, share and offline Passport QR, (5) photo compression, /api/count with a Gemini JSON response schema, editable markers, offline queue, (6) PWA offline caching.

Never put the API key in client code. Read GEMINI_API_KEY and GEMINI_MODEL from the environment, add .env.example and .gitignore, and listen on process.env.PORT. Run the build and tests, fix all errors, commit, then tell me how to test locally and give the Cloud Run deploy command.

## Prompt 2
Review the app against PRD.md and RULES.md and fix every gap. Check: works at 360px width, works offline after first load, loading/error/offline states, keyboard and screen reader basics, input validation and rate limit, no secrets in the repo. Add API tests with mocked Gemini. Write a clear English README: problem, solution, features, how Gemini is used, architecture, run, test, deploy, limitations. Do not add new features. Run build and tests, commit, and list anything still broken.
