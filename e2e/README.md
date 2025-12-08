# E2E Tests

End-to-end tests for the Ear Trainer application using Playwright.

## Setup

Tests are already configured. To run them:

```bash
# Run all e2e tests
npm run test:e2e

# Run tests in UI mode (interactive)
npm run test:e2e:ui

# Run tests in headed mode (see browser)
npm run test:e2e:headed

# Run tests in debug mode
npm run test:e2e:debug
```

## Test Structure

```
e2e/
├── interval-trainer/
│   ├── interval-trainer.spec.ts    # Phase 1 tests
│   └── page-objects/
│       └── interval-trainer.po.ts  # Page Object Model
└── support/
    └── test-utils.ts                # Test utilities and mocks
```

## Current Test Coverage

### Phase 1: Core Functionality ✅
- Page load and initial state (11 tests)
- Playing random intervals (6 tests)
- Answer selection and feedback (6 tests)
- Score tracking (3 tests)

**Total: 27 tests**

## Running Specific Tests

```bash
# Run only interval trainer tests
npx playwright test interval-trainer

# Run a specific test file
npx playwright test interval-trainer/interval-trainer.spec.ts

# Run tests matching a pattern
npx playwright test -g "Page Load"
```

## Test Reports

After running tests, view the HTML report:

```bash
npx playwright show-report
```

## Debugging

1. Use `npm run test:e2e:debug` to run tests in debug mode
2. Use `npm run test:e2e:ui` for interactive test runner
3. Check `test-results/` for screenshots and traces on failure

## Notes

- Audio is mocked to avoid actual playback delays
- Tests automatically start the dev server before running
- All tests run in Chromium by default


