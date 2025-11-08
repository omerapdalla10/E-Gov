// jest.setup.ts
import '@testing-library/jest-dom';

// Mock environment variables
process.env = {
	...process.env,
	NODE_ENV: 'test',
	API_URL: 'http://test-api.example.com',
	API_TIMEOUT: '30000',
	AUTH_DOMAIN: 'test-auth.example.com',
	USE_MOCK_API: 'true',
	DEBUG: 'false',
	LOG_LEVEL: 'error',
	APP_NAME: 'Test App',
	MAX_UPLOAD_SIZE: '10485760',
	BIOMETRIC_REF_ID: 'test-biometric-ref-id',
	NATIONAL_ID_NUMBER: 'test-national-id',
	BIRTH_JURISDICTION_ID: '123e4567-e89b-12d3-a456-426614174000',
	CREATED_BY_USER_ID: '123e4567-e89b-12d3-a456-426614174001',
	NATIONALITY_CODE: 'US',
	PREFERRED_LANGUAGE_CODE: 'en',
	TAXPAYER_TYPE_ID: '123e4567-e89b-12d3-a456-426614174002',
};

// Mock Remix hooks
jest.mock('@remix-run/react', () => ({
	useFetcher: () => ({
		Form: ({ children, ...props }: any) => {
			const React = require('react');
			return React.createElement('form', props, children);
		},
		submit: jest.fn(),
		data: null,
		state: 'idle',
	}),
	useNavigate: () => jest.fn(),
	useSubmit: () => jest.fn(),
	useLoaderData: () => ({}),
	useActionData: () => null,
	Link: ({ children, ...props }: any) => {
		const React = require('react');
		return React.createElement('a', props, children);
	},
}));

// Mock services API
jest.mock('~/api/services/api', () => ({
	servicesApi: {
		getServiceLookup: jest.fn().mockResolvedValue({
			data: {
				categories: [
					{ id: 'cat-1', name: 'Licenses' },
					{ id: 'cat-2', name: 'Permits' },
					{ id: 'cat-3', name: 'Registrations' },
				],
				responsibleAgencies: [
					{ id: 'agency-1', name: 'Business Affairs Department' },
					{ id: 'agency-2', name: 'Planning Department' },
				],
				jurisdictionLevels: [
					{ id: 'level-1', name: 'Municipal' },
					{ id: 'level-2', name: 'State' },
					{ id: 'level-3', name: 'Federal' },
				],
			},
		}),
		getDocumentDropdownData: jest.fn().mockResolvedValue({
			data: {
				documentTypes: [],
				documentTemplates: [],
				conditions: [],
			},
		}),
	},
}));

// Mock react-dnd
jest.mock('react-dnd', () => ({
	useDrag: () => [jest.fn(), jest.fn()],
	useDrop: () => [jest.fn(), jest.fn()],
	DndProvider: ({ children }: any) => children,
}));

jest.mock('react-dnd-html5-backend', () => ({
	HTML5Backend: jest.fn(),
}));

// Suppress React Router Future Flag Warnings
const originalWarn = console.warn;
console.warn = (...args) => {
	if (typeof args[0] === 'string' && args[0].includes('React Router Future Flag Warning')) {
		return;
	}
	originalWarn(...args);
};
