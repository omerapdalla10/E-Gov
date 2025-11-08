// cypress.config.ts
import { defineConfig } from 'cypress';

export default defineConfig({
	e2e: {
		defaultCommandTimeout: 10000, // Increase to 10 seconds

		baseUrl: 'http://localhost:5173',
		setupNodeEvents(on) {
			// implement node event listeners here
			on('task', {
				log(message) {
					console.log(message);
					return null;
				},
				table(message) {
					console.table(message);
					return null;
				},
			});
		},
		supportFile: false,
		specPattern: 'cypress/e2e/**/*.{js,jsx,ts,tsx}',
		viewportWidth: 1280,
		viewportHeight: 720,
		video: false,
		screenshotOnRunFailure: true,
		chromeWebSecurity: false,
	},

	component: {
		supportFile: false,
		devServer: {
			framework: 'react',
			bundler: 'vite',
		},
		specPattern: 'cypress/component/**/*.{js,jsx,ts,tsx}',
		viewportWidth: 1280,
		viewportHeight: 720,
	},
});
