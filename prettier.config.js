/** @type {import("prettier").Config} */
/** @type {import('prettier').Config & import('prettier-plugin-tailwindcss').PluginOptions} */

export default {
	trailingComma: "es5",
	useTabs: true,
	arrowParens: "always",
	semi: false,
	singleQuote: false,
	tailwindStylesheet: "./src/index.css",
	importOrder: [
		"^.+\\.css$",
		"^.+\\.(svg|png|jpg)$",
		"^[^./]", // Сторонние библиотеки (не начинаются с . или /)
		"^\\.", // Локальные импорты (./ и ../)
	],
	importOrderSeparation: true,
	importOrderSortSpecifiers: true,
	importOrderGroupNamespaceSpecifiers: true,
	plugins: [
		"@trivago/prettier-plugin-sort-imports",
		"prettier-plugin-tailwindcss", // must be last
	],
}
