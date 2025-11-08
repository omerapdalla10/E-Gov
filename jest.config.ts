import type { Config } from 'jest';

const config: Config = {
	preset: 'ts-jest',
	testEnvironment: 'jsdom',
	setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
	moduleNameMapper: {
		'^~/(.*)$': '<rootDir>/app/$1',
		'\\.(css|less|scss|sass)$': 'identity-obj-proxy',
		'^@remix-run/(.*)$': '<rootDir>/node_modules/@remix-run/$1',
	},
	transform: {
		'^.+\\.(ts|tsx|js|jsx)$': [
			'ts-jest',
			{
				tsconfig: 'tsconfig.json',
			},
		],
	},
	transformIgnorePatterns: [
		'node_modules/(?!(node-fetch|fetch-blob|formdata-polyfill|@remix-run)/)',
	],
	moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
	testPathIgnorePatterns: ['/node_modules/'],
};

export default config;
