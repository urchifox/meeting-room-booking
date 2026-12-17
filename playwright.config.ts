import type { PlaywrightTestConfig } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"
import { devices } from "playwright-core"

// The editor opens this repo as `c:\...`, while Node loads the Playwright
// runner from `C:\...`. A value import of `@playwright/test` in this file
// would bind the lowercase copy, and test() would miss the runner. Device
// presets come from `playwright-core`, and test files are pinned to the
// canonical path so they load the same copy as the runner.
const projectRoot = fs.realpathSync.native(import.meta.dirname)
const isCI = process.env.CI !== undefined && process.env.CI !== ""
const appURL = "http://localhost:5173/meeting-room-booking/"

const config: PlaywrightTestConfig = {
	testDir: path.join(projectRoot, "e2e"),
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 2 : 0,
	workers: isCI ? 1 : undefined,
	reporter: "html",
	use: {
		baseURL: appURL,
		trace: "on-first-retry",
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
		{
			name: "firefox",
			use: { ...devices["Desktop Firefox"] },
		},
		{
			name: "webkit",
			use: { ...devices["Desktop Safari"] },
		},
		{
			name: "Mobile Chrome",
			use: { ...devices["Pixel 5"] },
		},
		{
			name: "Mobile Safari",
			use: { ...devices["iPhone 12"] },
		},
	],
	webServer: {
		command: "npm run dev -- --port 5173 --strictPort",
		url: appURL,
		reuseExistingServer: !isCI,
	},
}

export default config
