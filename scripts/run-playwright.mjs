#!/usr/bin/env node
import { spawn } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

// Git Bash reports the repo as `c:\...`, but Node resolves this install as
// `C:\...`. Playwright then loads two copies of itself and tests never register.
const projectRoot = fs.realpathSync.native(
	path.resolve(import.meta.dirname, "..")
)
const cli = path.join(
	projectRoot,
	"node_modules",
	"@playwright",
	"test",
	"cli.js"
)

const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], {
	cwd: projectRoot,
	stdio: "inherit",
	env: process.env,
})

child.on("exit", (code, signal) => {
	if (signal !== null) {
		process.kill(process.pid, signal)
		return
	}
	process.exit(code ?? 1)
})
