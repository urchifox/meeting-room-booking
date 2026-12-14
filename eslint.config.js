import eslintComments from "@eslint-community/eslint-plugin-eslint-comments/configs"
import js from "@eslint/js"
import jsxA11y from "eslint-plugin-jsx-a11y"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import testingLibrary from "eslint-plugin-testing-library"
import vitest from "eslint-plugin-vitest"
import { globalIgnores } from "eslint/config"
import globals from "globals"
import tseslint from "typescript-eslint"

const eslintCommentsPlugin =
	eslintComments.recommended.plugins["@eslint-community/eslint-comments"]

export default tseslint.config([
	globalIgnores(["dist", "coverage"]),
	{
		linterOptions: {
			reportUnusedDisableDirectives: "error",
		},
	},
	{
		files: ["**/*.{ts,tsx}"],
		plugins: {
			"@eslint-community/eslint-comments": eslintCommentsPlugin,
		},
		extends: [
			js.configs.recommended,
			tseslint.configs.recommended,
			reactHooks.configs["recommended-latest"],
			reactRefresh.configs.vite,
			jsxA11y.flatConfigs.recommended,
		],
		languageOptions: {
			ecmaVersion: 2020,
			globals: globals.browser,
			parserOptions: {
				ecmaFeatures: {
					jsx: true,
				},
				project: ["./tsconfig.app.json", "./tsconfig.node.json"],
				tsconfigRootDir: import.meta.dirname,
			},
		},
		rules: {
			"@typescript-eslint/strict-boolean-expressions": [
				"error",
				{
					allowString: false,
					allowNumber: false,
					allowNullableObject: false,
				},
			],
			"@typescript-eslint/no-misused-promises": "error",
			"@typescript-eslint/no-floating-promises": "error",
			"@typescript-eslint/await-thenable": "warn",
			"@typescript-eslint/consistent-type-definitions": ["error", "type"],
			"@typescript-eslint/array-type": ["error", { default: "generic" }],
			"no-fallthrough": "off",
			"@typescript-eslint/no-unused-vars": "off",
			"@typescript-eslint/no-extra-non-null-assertion": "off",
			"@typescript-eslint/no-non-null-asserted-optional-chain": "off",
			"@typescript-eslint/no-unsafe-argument": "error",
			"@typescript-eslint/no-unsafe-assignment": "error",
			"@typescript-eslint/no-unsafe-call": "error",
			"@typescript-eslint/no-unsafe-enum-comparison": "error",
			"@typescript-eslint/no-unsafe-member-access": "error",
			"@typescript-eslint/no-unsafe-return": "error",
			"@typescript-eslint/no-unsafe-unary-minus": "error",
			"@typescript-eslint/consistent-type-assertions": [
				"error",
				{ assertionStyle: "as" },
			],
			"@typescript-eslint/no-non-null-assertion": "error",
			"@typescript-eslint/no-unnecessary-type-assertion": "error",
			"@typescript-eslint/explicit-module-boundary-types": "error",
			"@typescript-eslint/switch-exhaustiveness-check": "error",
			"@typescript-eslint/naming-convention": [
				"error",
				{
					selector: "default",
					format: ["camelCase"],
					leadingUnderscore: "allow",
					trailingUnderscore: "allow",
				},
				{
					selector: "import",
					format: ["camelCase", "PascalCase"],
				},
				{
					selector: "variable",
					format: ["camelCase", "UPPER_CASE"],
					leadingUnderscore: "allow",
					trailingUnderscore: "allow",
				},
				{
					selector: "variable",
					types: ["function"],
					format: ["camelCase", "PascalCase"],
				},
				{
					selector: "function",
					format: ["camelCase", "PascalCase"],
				},
				{
					selector: "typeLike",
					format: ["PascalCase"],
				},
				{
					selector: "enum",
					format: ["PascalCase", "UPPER_CASE"],
				},
				{
					selector: "enumMember",
					format: ["UPPER_CASE"],
				},
				{
					selector: "property",
					modifiers: ["requiresQuotes"],
					format: null,
				},
			],
			"@eslint-community/eslint-comments/require-description": "error",
			"@eslint-community/eslint-comments/no-unlimited-disable": "error",
			eqeqeq: ["error", "always"],
			"require-await": ["error"],
			"no-duplicate-imports": ["warn"],
			"jsx-a11y/label-has-associated-control": "error",
			"jsx-a11y/control-has-associated-label": "error",
			"jsx-a11y/prefer-tag-over-role": "error",
			"jsx-a11y/heading-has-content": "error",
		},
	},
	{
		files: ["**/*.{test,spec}.{ts,tsx}"],
		plugins: {
			vitest,
			"testing-library": testingLibrary,
		},
		languageOptions: {
			globals: vitest.environments.env.globals,
		},
		rules: {
			"vitest/no-conditional-in-test": "error",
			"vitest/expect-expect": [
				"error",
				{
					assertFunctionNames: [
						"expect",
						"expectState",
						"expectActiveDate",
						"expectBookingsOf",
						"expectModalOpenWithHeading",
						"expectBookingFormValues",
						"expectErrorModalOpen",
						"expectBookingFormError",
					],
				},
			],
			"vitest/no-identical-title": "error",
			"vitest/valid-title": ["error", { allowArguments: true }],
			"vitest/no-focused-tests": "error",
			"vitest/no-disabled-tests": "error",
			"testing-library/prefer-screen-queries": "error",
			"testing-library/no-container": "error",
			"testing-library/no-node-access": "error",
		},
	},
])
