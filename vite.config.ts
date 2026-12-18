import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import autoprefixer from "autoprefixer"
import type { Plugin } from "vite"
import dynamicImport from "vite-plugin-dynamic-import"
import { defineConfig } from "vitest/config"

function stableTestSvgImports(): Plugin {
	return {
		name: "stable-test-svg-imports",
		enforce: "pre",
		load(id) {
			if (process.env.VITEST === undefined || process.env.VITEST === "") {
				return null
			}

			const filename = id.split("?")[0]
			if (!filename.endsWith(".svg")) {
				return null
			}

			const name = filename.split(/[/\\]/).pop()
			return `export default ${JSON.stringify(name)}`
		},
	}
}

// https://vite.dev/config/
export default defineConfig({
	base: "/meeting-room-booking/",
	plugins: [stableTestSvgImports(), react(), dynamicImport(), tailwindcss()],
	build: {
		assetsInlineLimit: 0,
	},
	test: {
		globals: true,
		environment: "node",
		include: ["src/**/*.{test,spec}.{ts,tsx}"],
		setupFiles: ["./src/test/setup.ts"],
		restoreMocks: true,
		passWithNoTests: true,
		coverage: {
			provider: "v8",
			reporter: ["text", "json-summary"],
			include: ["src/**/*.{ts,tsx}"],
			exclude: [
				"src/main.tsx",
				"src/vite-env.d.ts",
				"src/test/**",
				"src/**/*.test.{ts,tsx}",
			],
		},
	},
	css: {
		postcss: {
			plugins: [
				autoprefixer({}), // add options if needed
			],
		},
	},
})
