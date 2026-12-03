import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import autoprefixer from "autoprefixer"
import dynamicImport from "vite-plugin-dynamic-import"
import { defineConfig } from "vitest/config"

// https://vite.dev/config/
export default defineConfig({
	base: "/meeting-room-booking/",
	plugins: [react(), dynamicImport(), tailwindcss()],
	build: {
		assetsInlineLimit: 0,
	},
	test: {
		globals: true,
		environment: "node",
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
