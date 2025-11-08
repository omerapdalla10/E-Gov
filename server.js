/* eslint-disable no-undef */
// Convert from CommonJS to ES Module syntax
import jsonServer from 'json-server';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const server = jsonServer.create();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const router = jsonServer.router(join(__dirname, 'db.json'));
const middlewares = jsonServer.defaults();

server.use(middlewares);
server.use(jsonServer.bodyParser);

// Custom middleware to log requests
server.use((req, res, next) => {
	console.log('Request received:', req.method, req.url);
	next();
});

// POST endpoint to verify token
server.get('/api/v1/auth/verify', (req, res) => {
	const authHeader = req.headers.authorization;
	const db = router.db;
	const storedAuth = db.get('auth').value();

	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return res.status(401).json({ message: 'Missing or invalid authorization header' });
	}

	const token = authHeader.split(' ')[1];
	const isValidToken = storedAuth && storedAuth.access_token === token;

	if (!isValidToken) {
		return res.status(401).json({ message: 'Invalid token' });
	}

	// Optionally include user data
	return res.json({ data: storedAuth.user });
});

// GET endpoint to retrieve auth data
server.get('/api/v1/auth/me', (req, res) => {
	try {
		const authHeader = req.headers.authorization;
		console.log(authHeader);
		const db = router.db;
		const authData = db.get('auth').value();
		if (!authData) {
			return res.status(404).json({ message: 'Authentication data not found' });
		}

		// Return the auth data (you might want to omit sensitive information in a real app)
		return res.json({
			data: authData.user,
		});
	} catch (error) {
		console.error('Error retrieving auth data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/permissions', (req, res) => {
	try {
		const db = router.db;
		const permissionData = db.get('permissions').value();
		if (!permissionData) {
			return res.status(404).json({ message: 'permission data not found' });
		}

		// Return the auth data (you might want to omit sensitive information in a real app)
		return res.json({
			data: permissionData,
		});
	} catch (error) {
		console.error('Error retrieving auth data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/roles', (req, res) => {
	try {
		const db = router.db;
		const rolesData = db.get('roles').value();

		if (!rolesData) {
			return res.status(404).json({ message: 'Roles data not found' });
		}

		// Extract query parameters
		const { sort_by = 'name', sort_direction = 'asc', page = 1, page_size = 10 } = req.query;

		// Convert page and page_size to numbers
		const pageNum = parseInt(page, 10);
		const pageSizeNum = parseInt(page_size, 10);

		// Start with all roles
		let filteredRoles = [...rolesData];

		// Apply sorting
		filteredRoles.sort((a, b) => {
			let aValue, bValue;

			switch (sort_by) {
				case 'name':
					aValue = a.name || '';
					bValue = b.name || '';
					break;
				case 'code':
					aValue = a.code || '';
					bValue = b.code || '';
					break;
				case 'created_at':
					aValue = new Date(a.created_at || 0);
					bValue = new Date(b.created_at || 0);
					break;
				case 'updated_at':
					aValue = new Date(a.updated_at || 0);
					bValue = new Date(b.updated_at || 0);
					break;
				default:
					aValue = a.name || '';
					bValue = b.name || '';
			}

			if (aValue < bValue) {
				return sort_direction === 'asc' ? -1 : 1;
			}
			if (aValue > bValue) {
				return sort_direction === 'asc' ? 1 : -1;
			}
			return 0;
		});

		// Calculate pagination
		const totalItems = filteredRoles.length;
		const totalPages = Math.ceil(totalItems / pageSizeNum);
		const currentPage = Math.min(Math.max(1, pageNum), totalPages || 1);
		const startIndex = (currentPage - 1) * pageSizeNum;
		const endIndex = startIndex + pageSizeNum;

		// Apply pagination
		const paginatedRoles = filteredRoles.slice(startIndex, endIndex);

		// Return the roles data with pagination meta
		return res.json({
			data: paginatedRoles,
			meta: {
				pagination: {
					page: currentPage,
					page_size: pageSizeNum,
					total_items: totalItems,
					total_pages: totalPages,
					has_next: currentPage < totalPages,
					has_prev: currentPage > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error retrieving roles data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.delete('/api/v1/admin/roles/:id', (req, res) => {
	try {
		const db = router.db; // Access the database
		const roleId = req.params.id; // Get the role ID from the request parameters

		// Find the role by ID in the 'roles' collection
		const existingRole = db.get('roles').find({ id: roleId }).value();

		if (!existingRole) {
			return res.status(404).json({ message: 'Role not found' });
		}

		// Remove the role from the database
		db.get('roles').remove({ id: roleId }).write();

		return res.status(200).json({ message: 'Role deleted successfully' });
	} catch (error) {
		console.error('Error deleting role:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/roles/:id', (req, res) => {
	try {
		const db = router.db;
		const roleId = req.params.id;
		const role = db.get('roles').find({ id: roleId }).value();

		if (!role) {
			return res.status(404).json({ message: 'Role not found' });
		}
		return res.json({ data: role });
	} catch (error) {
		console.error('Error retrieving role:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.put('/api/v1/admin/roles/:id', (req, res) => {
	try {
		const db = router.db;
		const roleId = req.params.id;
		const updatedRole = {
			name: 'Admin-test',
			code: 'ADMIN-test',
			first_name: 'user-test',
			last_name: '55-test',
			description: 'Full administrative access123',
			is_active: true,
			created_at: '2025-05-14T13:50:04.187Z',
			updated_at: '2025-05-14T13:50:04.187Z',
			permissions: [
				{
					id: 'perm-1',
					name: 'create:users',
					description: 'Create users',
				},
				{
					id: 'perm-2',
					name: 'read:users',
					description: 'View users',
				},
				{
					id: 'perm-3',
					name: 'update:users',
					description: 'Edit users',
				},
				{
					id: 'perm-4',
					name: 'delete:users',
					description: 'Delete users',
				},
				{
					id: 'perm-5',
					name: 'manage:users',
					description: 'Manage users',
				},
				{
					id: 'perm-6',
					name: 'create:roles',
					description: 'Create roles',
				},
				{
					id: 'perm-7',
					name: 'read:roles',
					description: 'View roles',
				},
				{
					id: 'perm-8',
					name: 'update:roles',
					description: 'Edit roles',
				},
				{
					id: 'perm-9',
					name: 'delete:roles',
					description: 'Delete roles',
				},
				{
					id: 'perm-10',
					name: 'manage:roles',
					description: 'Manage roles',
				},
				{
					id: 'perm-16',
					name: 'create:citizens',
					description: 'Create citizens',
				},
				{
					id: 'perm-17',
					name: 'read:citizens',
					description: 'View citizens',
				},
				{
					id: 'perm-18',
					name: 'update:citizens',
					description: 'Edit citizens',
				},
				{
					id: 'perm-19',
					name: 'delete:citizens',
					description: 'Delete citizens',
				},
				{
					id: 'perm-20',
					name: 'manage:citizens',
					description: 'Manage citizens',
				},
			],
		};

		if (!roleId || !updatedRole) {
			return res.status(400).json({ message: 'Role ID and updated data are required' });
		}

		const existingRole = db.get('roles').find({ id: roleId }).value();

		if (!existingRole) {
			return res.status(404).json({ message: 'Role not found' });
		}

		// Update the role in the database
		const updatedData = db.get('roles').find({ id: roleId }).assign(updatedRole).write();

		return res.status(200).json({
			message: 'Role updated successfully',
			data: updatedData,
		});
	} catch (error) {
		console.error('Error updating role:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.post('/api/v1/admin/roles', (req, res) => {
	try {
		const db = router.db;
		const newRole = {
			id: 'role-6',
			name: 'Admin-test',
			code: 'ADMIN-test',
			first_name: 'user-test',
			last_name: '55-test',
			description: 'Full administrative access',
			is_active: true,
			created_at: '2025-05-14T13:50:04.187Z',
			updated_at: '2025-05-14T13:50:04.187Z',
			permissions: [
				{
					id: 'perm-1',
					name: 'create:users',
					description: 'Create users',
				},
				{
					id: 'perm-2',
					name: 'read:users',
					description: 'View users',
				},
				{
					id: 'perm-3',
					name: 'update:users',
					description: 'Edit users',
				},
				{
					id: 'perm-4',
					name: 'delete:users',
					description: 'Delete users',
				},
				{
					id: 'perm-5',
					name: 'manage:users',
					description: 'Manage users',
				},
				{
					id: 'perm-6',
					name: 'create:roles',
					description: 'Create roles',
				},
				{
					id: 'perm-7',
					name: 'read:roles',
					description: 'View roles',
				},
				{
					id: 'perm-8',
					name: 'update:roles',
					description: 'Edit roles',
				},
				{
					id: 'perm-9',
					name: 'delete:roles',
					description: 'Delete roles',
				},
				{
					id: 'perm-10',
					name: 'manage:roles',
					description: 'Manage roles',
				},
				{
					id: 'perm-16',
					name: 'create:citizens',
					description: 'Create citizens',
				},
				{
					id: 'perm-17',
					name: 'read:citizens',
					description: 'View citizens',
				},
				{
					id: 'perm-18',
					name: 'update:citizens',
					description: 'Edit citizens',
				},
				{
					id: 'perm-19',
					name: 'delete:citizens',
					description: 'Delete citizens',
				},
				{
					id: 'perm-20',
					name: 'manage:citizens',
					description: 'Manage citizens',
				},
			],
		};

		if (!newRole || Object.keys(newRole).length === 0) {
			return res.status(400).json({ message: 'Invalid role data' });
		}

		// Push the new role into the 'roles' collection
		const insertedRole = db.get('roles').push(newRole).write();

		return res.status(201).json({
			message: 'Role added successfully',
			data: insertedRole,
		});
	} catch (error) {
		console.error('Error adding role:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET endpoint to retrieve users
server.get('/api/v1/admin/users', (req, res) => {
	try {
		const db = router.db;
		const usersData = db.get('users').value();

		if (!usersData) {
			return res.status(404).json({ message: 'Users data not found' });
		}

		// Extract query parameters
		const {
			username,
			account_status,
			role_id,
			sort_by = 'username',
			sort_direction = 'asc',
			page = 1,
			page_size = 10,
		} = req.query;
		console.log(req.query);
		// Convert page and page_size to numbers
		const pageNum = parseInt(page, 10);
		const pageSizeNum = parseInt(page_size, 10);

		// Start with all users
		let filteredUsers = [...usersData];

		// Apply filters
		if (username) {
			filteredUsers = filteredUsers.filter(user =>
				user.username.toLowerCase().includes(username.toLowerCase()),
			);
		}

		if (account_status) {
			filteredUsers = filteredUsers.filter(user => user.account_status === account_status);
		}

		if (role_id) {
			filteredUsers = filteredUsers.filter(
				user => user.roles && user.roles.some(role => role.id === role_id),
			);
		}

		// Apply sorting
		filteredUsers.sort((a, b) => {
			let aValue, bValue;

			switch (sort_by) {
				case 'username':
					aValue = a.username || '';
					bValue = b.username || '';
					break;
				case 'account_status':
					aValue = a.account_status || '';
					bValue = b.account_status || '';
					break;
				case 'created_at':
					aValue = new Date(a.created_at || 0);
					bValue = new Date(b.created_at || 0);
					break;
				case 'updated_at':
					aValue = new Date(a.updated_at || 0);
					bValue = new Date(b.updated_at || 0);
					break;
				case 'last_login_at':
					aValue = new Date(a.last_login_at || 0);
					bValue = new Date(b.last_login_at || 0);
					break;
				default:
					aValue = a.username || '';
					bValue = b.username || '';
			}

			if (aValue < bValue) {
				return sort_direction === 'asc' ? -1 : 1;
			}
			if (aValue > bValue) {
				return sort_direction === 'asc' ? 1 : -1;
			}
			return 0;
		});

		// Calculate pagination
		const totalItems = filteredUsers.length;
		const totalPages = Math.ceil(totalItems / pageSizeNum);
		const currentPage = Math.min(Math.max(1, pageNum), totalPages || 1);
		const startIndex = (currentPage - 1) * pageSizeNum;
		const endIndex = startIndex + pageSizeNum;

		// Apply pagination
		const paginatedUsers = filteredUsers.slice(startIndex, endIndex);
		console.log(paginatedUsers);
		// Return the users data with pagination meta
		return res.json({
			data: paginatedUsers,
			meta: {
				pagination: {
					page: currentPage,
					page_size: pageSizeNum,
					total_items: totalItems,
					total_pages: totalPages,
					has_next: currentPage < totalPages,
					has_prev: currentPage > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error retrieving users data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.post('/api/v1/auth/register', (req, res) => {
	try {
		const db = router.db;
		const newUser = req.body;
		console.log('newUser', newUser);
		// Validate the incoming data
		if (!newUser.username || !newUser.email || !newUser.password) {
			return res.status(400).json({ message: 'Invalid user data' });
		}

		// Generate a unique user ID
		const userId = `user-${Date.now()}`;
		const createdAt = new Date().toISOString();

		// Add additional fields to the user object
		const userToInsert = {
			id: userId,
			username: newUser.username,
			first_name: newUser.first_name,
			last_name: newUser.last_name,
			account_status: newUser.account_status ? 'Active' : 'Pending',
			mfa_enabled: false,
			last_login_at: null,
			failed_login_attempts: 0,
			lockout_until: null,
			created_at: createdAt,
			updated_at: createdAt,
			roles: [
				{
					id: 'role-2',
					name: 'User',
					is_active: true,
					created_at: '2025-05-15T09:37:33.180Z',
					updated_at: '2025-05-15T09:37:33.180Z',
				},
			],
		};
		// Add the new user to the database
		db.get('users').push(userToInsert).write();

		return res.status(201).json({
			message: 'User created successfully',
			data: userToInsert,
		});
	} catch (error) {
		console.error('Error creating user:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.put('/api/v1/admin/users/:id', (req, res) => {
	try {
		const db = router.db; // Access the database
		const userId = req.params.id; // Get the user ID from the request parameters
		const updatedUserData = req.body; // Get the updated user data from the request body

		// Validate the incoming data
		if (!updatedUserData || Object.keys(updatedUserData).length === 0) {
			return res.status(400).json({ message: 'Invalid user data' });
		}

		// Find the user by ID in the 'users' collection
		const existingUser = db.get('users').find({ id: userId }).value();

		if (!existingUser) {
			return res.status(404).json({ message: 'User not found' });
		}
		const createdAt = new Date().toISOString();
		const updatedUserDataFin = {
			id: userId,
			username: updatedUserData.username,
			first_name: updatedUserData.first_name,
			last_name: updatedUserData.last_name,
			account_status: updatedUserData.account_status,
			mfa_enabled: updatedUserData.mfa_enabled || false, // Allow dynamic MFA setting
			last_login_at: updatedUserData.last_login_at || null, // Optional field
			failed_login_attempts: updatedUserData.failed_login_attempts || 0, // Optional field
			lockout_until: updatedUserData.lockout_until || null, // Optional field
			created_at: createdAt,
			updated_at: createdAt,
			roles: [
				{
					id: 'role-2',
					name: 'User',
					is_active: true,
					created_at: createdAt,
					updated_at: createdAt,
				},
			], // Allow dynamic roles or default to a "User" role
		};
		// Update the user in the database
		const updatedUser = db.get('users').find({ id: userId }).assign(updatedUserDataFin).write();

		return res.status(200).json({
			message: 'User updated successfully',
			data: updatedUser,
		});
	} catch (error) {
		console.error('Error updating user:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/users/:id', (req, res) => {
	try {
		const db = router.db; // Access the database
		const userId = req.params.id; // Get the user ID from the request parameters

		// Find the user by ID in the 'users' collection
		const user = db.get('users').find({ id: userId }).value();

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		// Return the user data
		return res.json({ data: user });
	} catch (error) {
		console.error('Error retrieving user:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// POST endpoint for refreshing tokens
server.post('/api/v1/auth/refresh', (req, res) => {
	try {
		// Check if request body exists
		console.log('req.body', req.body);
		if (!req.body || !req.body.refresh_token) {
			return res.status(400).json({ message: 'Refresh token is required' });
		}

		const { refresh_token } = req.body;
		const db = router.db;
		const storedAuth = db.get('auth').value();

		// Validate the refresh token
		if (!storedAuth || storedAuth.refresh_token !== refresh_token) {
			return res.status(401).json({ message: 'Invalid or expired refresh token' });
		}

		// Generate a new access token
		const newAccessToken =
			'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxMjM0NTY3ODkwLCJleHBpcnkiOjE2Mjc5NjY3OTY1OTAsInN1YiI6ImFsaWNlQGV4YW1wbGUuY29tIiwiaWF0IjoxNjI3OTY2Nzk2LCJleHBpcnkiOjE2Mjc5NzAyNTY1OTAsImlzcyI6Im15YXBwLmNvbSIsImF1ZCI6Im15YXBwLmNvbSIsInNjb3BlIjoicmVhZCIsIm5vbmNlIjoicm9sZXMiLCJqdGkiOiIxMjM0NTY3ODkwIiwiY2lkIjoiMSJ9.fgHqZxgq6jl_vpnO1MdXX63ExzD0tA6yJ9BwRlbBzA0';
		const newRefreshToken = 'd6d65f16-df14-45b4-9459-b4d0229c14c5';

		// Update stored tokens
		db.set('auth.access_token', newAccessToken).set('auth.refresh_token', newRefreshToken).write();

		// Return the new tokens
		return res.json({
			data: {
				access_token: newAccessToken,
				refresh_token: newRefreshToken,
				expires_in: 3600,
				user: storedAuth.user,
			},
		});
	} catch (error) {
		console.error('Token refresh error:', error);
		return res.status(500).json({ message: 'Server error during token refresh' });
	}
});

// You can also use POST, PUT, DELETE, etc.
server.post('/api/v1/auth/login', (req, res) => {
	try {
		// Check if req.body exists
		console.log(req);
		if (!req.body) {
			return res.status(400).json({ message: 'Request body is missing' });
		}
		const { username, password } = req.body;
		const db = router.db;
		// Log after safely extracting the values
		if (username === 'user55' && password === 'user55') {
			const accessToken =
				'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxMjM0NTY3ODkwLCJleHBpcnkiOjE2Mjc5NjY3OTY1OTAsInN1YiI6ImFsaWNlQGV4YW1wbGUuY29tIiwiaWF0IjoxNjI3OTY2Nzk2LCJleHBpcnkiOjE2Mjc5NzAyNTY1OTAsImlzcyI6Im15YXBwLmNvbSIsImF1ZCI6Im15YXBwLmNvbSIsInNjb3BlIjoicmVhZCIsIm5vbmNlIjoicm9sZXMiLCJqdGkiOiIxMjM0NTY3ODkwIiwiY2lkIjoiMSJ9.fgHqZxgq6jl_vpnO1MdXX63ExzD0tA6yJ9BwRlbBzA0';
			db.set('auth', {
				access_token: accessToken,
				refresh_token: 'd6d65f16-df14-45b4-9459-b4d0229c14c5',
				expires_In: 3600,
				user: {
					email: 'user55@gmail.com',
					id: 'user-55',
					username: 'user55',
					password: 'user55',
					first_name: 'user',
					last_name: '55',
					account_status: 'Active',
					mfa_enabled: true,
					last_login_at: '2025-05-13T09:23:54.744Z',
					failed_login_attempts: 4,
					lockout_until: null,
					created_at: '2025-05-13T09:23:54.744Z',
					updated_at: '2025-05-13T09:23:54.744Z',
					roles: [
						{
							id: 'role-1',
							name: 'Admin',
							code: 'ADMIN',
							description: 'Full administrative access',
							is_active: true,
							created_at: new Date().toISOString(),
							updated_at: new Date().toISOString(),
							permissions: [
								{
									id: '47b6d1a9-f4af-4d36-b26a-e207fb2fde56',
									name: 'READ:ALL',
									description: 'can read anything for development propose only',
								},
								{
									id: '6b92b8c3-3ac6-4bcd-b3a7-b01dec4b389d',
									name: 'WRITE:ALL',
									description: 'can write anything for development propose only',
								},
							],
						},
					],
				},
			}).write();
			res.setHeader(
				'Set-Cookie',
				`authToken=${encodeURIComponent(
					accessToken,
				)}; Max-Age=3600; Path=/; HttpOnly; SameSite=Strict`,
			);
			return res.json({
				data: {
					access_token: accessToken,
					refresh_token: 'd6d65f16-df14-45b4-9459-b4d0229c14c5',
					expires_in: 3600,
					user: {
						email: 'user55@gmail.com',
						id: 'user-55',
						username: 'user55',
						password: 'user55',
						first_name: 'user',
						last_name: '55',
						account_status: 'Active',
						mfa_enabled: true,
						last_login_at: '2025-05-13T09:23:54.744Z',
						failed_login_attempts: 4,
						lockout_until: null,
						created_at: '2025-05-13T09:23:54.744Z',
						updated_at: '2025-05-13T09:23:54.744Z',
						roles: [
							{
								id: 'role-1',
								name: 'Admin',
								code: 'ADMIN',
								description: 'Full administrative access',
								is_active: true,
								created_at: new Date().toISOString(),
								updated_at: new Date().toISOString(),
								permissions: [
									{
										id: '47b6d1a9-f4af-4d36-b26a-e207fb2fde56',
										name: 'READ:ALL',
										description: 'can read anything for development propose only',
									},
									{
										id: '6b92b8c3-3ac6-4bcd-b3a7-b01dec4b389d',
										name: 'WRITE:ALL',
										description: 'can write anything for development propose only',
									},
								],
							},
						],
					},
				},
			});
		} else {
			return res.status(401).json({ message: 'Invalid credentials' });
		}
	} catch (error) {
		console.error('Login error:', error);
		next(error); // Pass error to the error handling middleware
	}
});

server.get('/api/v1/admin/person/persons', (req, res) => {
	try {
		const db = router.db; // Access the database
		const citizensData = db.get('citizens').value(); // Retrieve citizens data from the database
		const authHeader = req.headers.authorization;
		console.log(authHeader);

		if (!citizensData || citizensData.length === 0) {
			return res.status(404).json({ message: 'Citizens data not found' });
		}

		// Extract query parameters
		const {
			first_name,
			last_name,
			national_id,
			sort_by = 'first_name',
			sort_direction = 'asc',
			page = 1,
			page_size = 10,
		} = req.query;

		// Convert page and page_size to numbers
		const pageNum = parseInt(page, 10);
		const pageSizeNum = parseInt(page_size, 10);

		// Start with all citizens
		let filteredCitizens = [...citizensData];

		// Apply filters
		if (first_name) {
			filteredCitizens = filteredCitizens.filter(
				citizen =>
					citizen.first_name_enc &&
					citizen.first_name_enc.toLowerCase().includes(first_name.toLowerCase()),
			);
		}

		if (last_name) {
			filteredCitizens = filteredCitizens.filter(
				citizen =>
					citizen.last_name_enc &&
					citizen.last_name_enc.toLowerCase().includes(last_name.toLowerCase()),
			);
		}

		if (national_id) {
			filteredCitizens = filteredCitizens.filter(
				citizen =>
					citizen.national_id_number_enc &&
					citizen.national_id_number_enc.toLowerCase().includes(national_id.toLowerCase()),
			);
		}

		// Apply sorting
		filteredCitizens.sort((a, b) => {
			let aValue, bValue;

			switch (sort_by) {
				case 'first_name':
					aValue = a.first_name_enc || '';
					bValue = b.first_name_enc || '';
					break;
				case 'last_name':
					aValue = a.last_name_enc || '';
					bValue = b.last_name_enc || '';
					break;
				case 'national_id':
					aValue = a.national_id_number_enc || '';
					bValue = b.national_id_number_enc || '';
					break;
				case 'date_of_birth':
					aValue = new Date(a.date_of_birth_enc || 0);
					bValue = new Date(b.date_of_birth_enc || 0);
					break;
				case 'created_at':
					aValue = new Date(a.created_at || 0);
					bValue = new Date(b.created_at || 0);
					break;
				case 'updated_at':
					aValue = new Date(a.updated_at || 0);
					bValue = new Date(b.updated_at || 0);
					break;
				default:
					aValue = a.first_name_enc || '';
					bValue = b.first_name_enc || '';
			}

			if (aValue < bValue) {
				return sort_direction === 'asc' ? -1 : 1;
			}
			if (aValue > bValue) {
				return sort_direction === 'asc' ? 1 : -1;
			}
			return 0;
		});

		// Calculate pagination
		const totalItems = filteredCitizens.length;
		const totalPages = Math.ceil(totalItems / pageSizeNum);
		const currentPage = Math.min(Math.max(1, pageNum), totalPages || 1);
		const startIndex = (currentPage - 1) * pageSizeNum;
		const endIndex = startIndex + pageSizeNum;

		// Apply pagination
		const paginatedCitizens = filteredCitizens.slice(startIndex, endIndex);

		// Return the citizens data with pagination meta
		return res.json({
			data: paginatedCitizens,
			meta: {
				pagination: {
					page: currentPage,
					page_size: pageSizeNum,
					total_items: totalItems,
					total_pages: totalPages,
					has_next: currentPage < totalPages,
					has_prev: currentPage > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error retrieving citizens data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
server.post('/api/v1/admin/person/persons', (req, res) => {
	try {
		const db = router.db; // Access the database
		const newCitizen = req.body.person; // Get the new citizen data from the request body

		// Validate the incoming data
		if (
			!newCitizen.first_name_enc ||
			!newCitizen.last_name_enc ||
			!newCitizen.national_id_number_enc ||
			!newCitizen.date_of_birth_enc ||
			!newCitizen.gender_enc
		) {
			return res.status(400).json({ message: 'Invalid citizen data' });
		}

		// Generate a unique citizen ID
		const citizenId = `person-${Date.now()}`;
		const createdAt = new Date().toISOString();

		// Add additional fields to the citizen object
		const citizenToInsert = {
			person_id: citizenId,
			first_name_enc: newCitizen.first_name_enc,
			middle_name_enc: newCitizen.middle_name_enc || null,
			last_name_enc: newCitizen.last_name_enc,
			national_id_number_enc: newCitizen.national_id_number_enc,
			date_of_birth_enc: newCitizen.date_of_birth_enc,
			gender_enc: newCitizen.gender_enc,
			// marital_status_enc: newCitizen.marital_status_enc || null,
			// occupation_enc: newCitizen.occupation_enc || null,
			// education_level_enc: newCitizen.education_level_enc || null,
			// nationality_code: newCitizen.nationality_code || null,
			// preferred_language_code: newCitizen.preferred_language_code || null,
			// place_of_birth_enc: newCitizen.place_of_birth_enc || null,
			is_deleted: false,
			is_deceased: false,
			created_at: createdAt,
			updated_at: createdAt,
		};

		// Add the new citizen to the database
		db.get('citizens').push(citizenToInsert).write();

		return res.status(201).json({
			message: 'Citizen added successfully',
			data: citizenToInsert,
		});
	} catch (error) {
		console.error('Error adding citizen:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/person/persons/:id', (req, res) => {
	try {
		const db = router.db;
		const personId = req.params.id;
		console.log('Fetching profile for personId:', personId);

		// Get raw citizen data (with all fields flattened)
		const citizen = db.get('citizens').find({ person_id: personId }).value();

		if (!citizen) {
			return res.status(404).json({ message: 'Person not found' });
		}

		// Map base person fields
		const {
			addresses = [],
			contact_details = [],
			documents = [],
			birth_record = null,
			death_record = null,
			marriage_records = [],
			...personFields
		} = citizen;

		// Normalize addresses
		const addressesNormalized = addresses.map(addr => ({
			personId: addr.person_id,
			addressId: addr.address_id,
			addressType: addr.address_type,
			startDate: addr.start_date,
			endDate: addr.end_date,
			isPrimary: addr.is_primary,
			createdAt: addr.created_at,
			address: addr.address && {
				addressId: addr.address.address_id,
				jurisdictionId: addr.address.jurisdiction_id,
				streetLine1: addr.address.street_line_1,
				streetLine2: addr.address.street_line_2,
				city: addr.address.city,
				stateProvince: addr.address.state_province,
				postalCode: addr.address.postal_code,
				countryCode: addr.address.country_code,
				latitude: addr.address.latitude,
				longitude: addr.address.longitude,
				verificationStatus: addr.address.verification_status,
				verifiedAt: addr.address.verified_at,
				verifiedByUserId: addr.address.verified_by_user_id,
				createdAt: addr.address.created_at,
				updatedAt: addr.address.updated_at,
			},
		}));

		// Normalize contact details
		const contactDetailsNormalized = contact_details.map(cd => ({
			personId: cd.person_id,
			contactDetailId: cd.contact_detail_id,
			createdAt: cd.created_at,
			contactDetail: cd.contact_detail && {
				contactDetailId: cd.contact_detail.contact_detail_id,
				contactType: cd.contact_detail.contact_type,
				contactValue: cd.contact_detail.contact_value,
				isPrimary: cd.contact_detail.is_primary,
				verificationStatus: cd.contact_detail.verification_status,
				verifiedAt: cd.contact_detail.verified_at,
				verificationCode: cd.contact_detail.verification_code,
				codeExpiry: cd.contact_detail.code_expiry,
				createdAt: cd.contact_detail.created_at,
				updatedAt: cd.contact_detail.updated_at,
			},
		}));

		// Normalize documents
		const documentsNormalized = documents.map(doc => ({
			documentId: doc.document_id,
			personId: doc.person_id,
			documentType: doc.document_type,
			documentNumber: doc.document_number,
			issuingAuthority: doc.issuing_authority,
			issuingCountryCode: doc.issuing_country_code,
			issueDate: doc.issue_date,
			expiryDate: doc.expiry_date,
			verificationStatus: doc.verification_status,
			verifiedAt: doc.verified_at,
			verifiedByUserId: doc.verified_by_user_id,
			documentScanRef: doc.document_scan_ref,
			createdAt: doc.created_at,
			updatedAt: doc.updated_at,
			createdByUserId: doc.created_by_user_id,
			updatedByUserId: doc.updated_by_user_id,
		}));

		// Final structured response
		const response = {
			Person: personFields,
			addresses: addressesNormalized,
			contactDetails: contactDetailsNormalized,
			documents: documentsNormalized,
			birthRecord: birth_record,
			deathRecord: death_record,
			marriageRecords: marriage_records,
		};

		return res.json({ data: response });
	} catch (error) {
		console.error('Error retrieving person profile:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/person/persons/:id/profile', (req, res) => {
	try {
		const db = router.db; // Access the database
		const citizenId = req.params.id; // Get the citizen ID from the request parameters
		console.log(citizenId);
		// Find the citizen by ID in the 'citizens' collection
		const citizen = db.get('citizens').find({ person_id: citizenId }).value();
		console.log(citizen);
		if (!citizen) {
			return res.status(404).json({ message: 'Citizen not found' });
		}

		// Return the citizen data
		return res.json({ data: citizen });
	} catch (error) {
		console.error('Error retrieving citizen:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.put('/api/v1/citizens/:id', (req, res) => {
	try {
		const db = router.db; // Access the database
		const citizenId = req.params.id; // Get the citizen ID from the request parameters
		const updatedCitizenData = req.body; // Get the updated citizen data from the request body

		// Validate the incoming data
		if (!updatedCitizenData || Object.keys(updatedCitizenData).length === 0) {
			return res.status(400).json({ message: 'Invalid citizen data' });
		}

		// Find the citizen by ID in the 'citizens' collection
		const existingCitizen = db.get('citizens').find({ person_id: citizenId }).value();

		if (!existingCitizen) {
			return res.status(404).json({ message: 'Citizen not found' });
		}

		// Return the updated citizen data in the desired structure
		const citizenToReturn = {
			person_id: citizenId,
			first_name_enc: updatedCitizenData.first_name_enc,
			middle_name_enc: updatedCitizenData.middle_name_enc || null,
			last_name_enc: updatedCitizenData.last_name_enc,
			national_id_number_enc: updatedCitizenData.national_id_number_enc,
			date_of_birth_enc: updatedCitizenData.date_of_birth_enc,
			gender_enc: updatedCitizenData.gender_enc,
			// marital_status_enc: updatedCitizen.marital_status_enc || null,
			// occupation_enc: updatedCitizen.occupation_enc || null,
			// education_level_enc: updatedCitizen.education_level_enc || null,
			// nationality_code: updatedCitizen.nationality_code || null,
			// preferred_language_code: updatedCitizen.preferred_language_code || null,
			// place_of_birth_enc: updatedCitizen.place_of_birth_enc || null,
			is_deleted: updatedCitizenData.is_deleted,
			is_deceased: updatedCitizenData.is_deceased,
			created_at: updatedCitizenData.created_at,
			updated_at: updatedCitizenData.updated_at,
		};
		// Update the citizen in the database
		// const updatedCitizen = db
		// 	.get('citizens')
		// 	.find({ person_id: citizenId })
		// 	.assign({
		// 		...existingCitizen,
		// 		...citizenToReturn,
		// 		updated_at: new Date().toISOString(), // Update the timestamp
		// 	})
		// 	.write();

		return res.status(200).json({
			message: 'Citizen updated successfully',
			data: citizenToReturn,
		});
	} catch (error) {
		console.error('Error updating citizen:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// POST endpoint for requesting password reset
server.post('/api/v1/auth/reset-password', (req, res) => {
	try {
		// Check if request body exists
		if (!req.body || (!req.body.email && !req.body.username)) {
			return res.status(400).json({
				error: 'Bad request',
				message: 'Invalid request format',
			});
		}

		const { email, username } = req.body;
		const db = router.db;
		const users = db.get('users').value();

		// Check if the user exists (but don't reveal this information in the response)
		let userExists = false;

		if (email) {
			userExists = users.some(user => user.email === email);
		} else if (username) {
			userExists = users.some(user => user.username === username);
		}

		// For a real implementation, this would trigger an email
		// Here we'll just log it for demonstration purposes
		if (userExists) {
			console.log(
				`Password reset requested for ${
					email || username
				}. Would send reset email in a real system.`,
			);

			// // Generate a reset token and store it (not visible to client)
			// const resetToken = `reset-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
			// const tokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

			// In a real system, you would store this token in the database
			// and associate it with the user
		}

		// Always return the same response regardless of whether the user exists
		// This prevents email enumeration attacks
		if (userExists) {
			return res.status(200).json({
				message: 'If your email is registered, you will receive a password reset link',
			});
		} else {
			res.status(401).json({
				message: 'error feeling',
			});
		}
	} catch (error) {
		console.error('Password reset request error:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// PUT endpoint for resetting password with token
server.put('/api/v1/auth/reset-password', (req, res) => {
	try {
		// Check if request body exists and has the required fields
		if (!req.body || !req.body.token || !req.body.new_password) {
			return res.status(400).json({
				error: 'Bad request',
				message: 'Invalid request format',
			});
		}

		const { token, new_password } = req.body;
		const db = router.db;

		// Validate password requirements
		const passwordRegex = {
			uppercase: /[A-Z]/,
			lowercase: /[a-z]/,
			number: /[0-9]/,
			special: /[^A-Za-z0-9]/,
		};

		if (new_password.length < 8) {
			return res.status(400).json({
				error: 'Invalid password',
				message: 'Password must be at least 8 characters',
			});
		}

		if (
			!passwordRegex.uppercase.test(new_password) ||
			!passwordRegex.lowercase.test(new_password) ||
			!passwordRegex.number.test(new_password) ||
			!passwordRegex.special.test(new_password)
		) {
			return res.status(400).json({
				error: 'Invalid password',
				message: 'Password must contain uppercase, lowercase, number, and special characters',
			});
		}

		// For demo purposes, we'll accept a specific token or validate from a simulated token store
		// In a real application, you would look up the token in your database

		// Simulated token validation (for testing)
		const validTokens = {
			[token]: { userId: 'user-1', expires: Date.now() + 3600000 },
			// Add more test tokens as needed
		};

		// Check if token exists and is not expired
		if (!validTokens[token] || validTokens[token].expires < Date.now()) {
			return res.status(401).json({
				error: 'Unauthorized',
				message: 'Invalid or expired reset token',
			});
		}

		// Get the associated user ID
		const userId = validTokens[token].userId;

		// In a real app, you would hash the password before storing it

		// Find the user and update their password
		const user = db.get('users').find({ id: userId }).value();

		if (!user) {
			// This shouldn't happen in normal flow since we've validated the token
			return res.status(404).json({
				error: 'Not found',
				message: 'User not found',
			});
		}

		// Update the user's password
		db.get('users').find({ id: userId }).assign({ password: new_password }).write();

		// In a real app, you would also invalidate the used token

		return res.status(200).json({
			message: 'Password reset successfully',
		});
	} catch (error) {
		console.error('Password reset error:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.put('/api/v1/auth/change-password', (req, res) => {
	try {
		// Check if request body exists and has the required fields
		return res.status(200).json({
			message: 'Password changes',
		});
	} catch (error) {
		console.error('Password reset error:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// PUT endpoint for toggling MFA setting
server.put('/api/v1/auth/change-mfa', (req, res) => {
	try {
		console.log('asas');
		// Check if request body exists and has the required field
		if (!req.body || req.body.changeMfa === undefined) {
			return res.status(400).json({
				error: 'Bad request',
				message: "Invalid request format. 'changeMfa' field is required.",
			});
		}

		const db = router.db;
		const storedAuth = db.get('auth').value();

		// Validate the token

		const { changeMfa } = req.body;
		const userId = storedAuth.user.id;

		// Find the user in the database
		const user = db.get('users').find({ id: userId }).value();

		// if (!user) {
		//   return res.status(404).json({
		//     error: "Not found",
		//     message: "User not found",
		//   });
		// }

		// Update MFA setting for the user
		db.get('users')
			.find({ id: userId })
			.assign({ mfa_enabled: Boolean(changeMfa) })
			.write();

		// Also update the MFA setting in the auth object
		db.get('auth').set('user.mfa_enabled', Boolean(changeMfa)).write();

		// Return success response with updated user data
		return res.status(200).json({
			message: `MFA has been ${changeMfa ? 'enabled' : 'disabled'} successfully`,
			data: {
				user: {
					...user,
					mfa_enabled: Boolean(changeMfa),
				},
			},
		});
	} catch (error) {
		console.error('MFA update error:', error);
		return res.status(500).json({
			error: 'Server error',
			message: 'Failed to update MFA settings',
		});
	}
});
server.put('/api/v1/auth/change-status', (req, res) => {
	try {
		console.log('Account deactivation request received');
		if (!req.body || req.body.account_status === undefined) {
			return res.status(400).json({
				error: 'Bad request',
				message: "Invalid request format. 'account_status' field is required.",
			});
		}

		const db = router.db;
		const storedAuth = db.get('auth').value();

		// Validate the token (assuming token validation happens elsewhere)

		// Convert account_status to string value "Active" or "Inactive"
		const statusValue = req.body.account_status;

		// Update ONLY the account_status in the auth object
		db.get('auth').set('user.account_status', statusValue).write();

		// Return success response
		return res.status(200).json({
			message: `Account has been ${req.body.account_status} successfully`,
			data: {
				user: {
					...storedAuth.user,
					account_status: statusValue,
				},
			},
		});
	} catch (error) {
		console.error('Account status update error:', error);
		return res.status(500).json({
			error: 'Server error',
			message: 'Failed to update account status',
		});
	}
});

// Add these endpoints to your existing JSON server file

// Helper function to validate UUID format
const isValidUUID = uuid => {
	const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
	return uuidRegex.test(uuid);
};

// Helper function to generate UUID
const generateUUID = () => {
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
		const r = (Math.random() * 16) | 0;
		const v = c == 'x' ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
};

// Helper function to check date is within last 7 days
// const isRecentlyUpdated = dateString => {
// 	const updateDate = new Date(dateString);
// 	const weekAgo = new Date();
// 	weekAgo.setDate(weekAgo.getDate() - 7);
// 	return updateDate > weekAgo;
// };

// ============= CATEGORIES ENDPOINTS =============

server.get('/api/v1/admin/config/categories', (req, res) => {
	try {
		const db = router.db;
		const categories = db.get('categories').value();

		console.log('📊 Categories API called with query:', req.query);

		// Parse query parameters
		const {
			is_active,
			sort_by = 'name',
			sort_direction = 'asc',
			page = 1,
			page_size = 10,
		} = req.query;

		let filteredCategories = [...categories];
		console.log('📋 Original categories count:', filteredCategories.length);

		// Filter by active status if specified
		if (is_active !== undefined) {
			const isActiveBoolean = is_active === 'true';
			filteredCategories = filteredCategories.filter(cat => cat.is_active === isActiveBoolean);
			console.log('🔍 After filtering by is_active:', filteredCategories.length);
		}

		// Sort categories
		console.log('🔄 Sorting by:', sort_by, 'direction:', sort_direction);

		filteredCategories.sort((a, b) => {
			let aValue, bValue;

			// Get values based on sort field
			switch (sort_by) {
				case 'name':
					aValue = (a.name || '').toLowerCase();
					bValue = (b.name || '').toLowerCase();
					break;
				case 'sort_order':
					aValue = parseInt(a.sort_order) || 0;
					bValue = parseInt(b.sort_order) || 0;
					break;
				case 'created_at':
					aValue = new Date(a.created_at || 0);
					bValue = new Date(b.created_at || 0);
					break;
				case 'updated_at':
					aValue = new Date(a.updated_at || 0);
					bValue = new Date(b.updated_at || 0);
					break;
				default:
					aValue = a[sort_by] || '';
					bValue = b[sort_by] || '';
			}

			// Compare values
			let comparison = 0;
			if (aValue < bValue) {
				comparison = -1;
			} else if (aValue > bValue) {
				comparison = 1;
			}

			// Apply sort direction
			return sort_direction === 'desc' ? -comparison : comparison;
		});

		console.log(
			'✅ After sorting, first few items:',
			filteredCategories.slice(0, 3).map(cat => ({
				name: cat.name,
				sort_order: cat.sort_order,
				created_at: cat.created_at,
			})),
		);

		// Pagination calculations
		const pageNum = parseInt(page);
		const pageSizeNum = parseInt(page_size);
		const totalItems = filteredCategories.length;
		const totalPages = Math.ceil(totalItems / pageSizeNum);
		const startIndex = (pageNum - 1) * pageSizeNum;
		const endIndex = startIndex + pageSizeNum;

		const paginatedCategories = filteredCategories.slice(startIndex, endIndex);

		console.log('📄 Pagination:', {
			pageNum,
			pageSizeNum,
			totalItems,
			totalPages,
			startIndex,
			endIndex,
			returned: paginatedCategories.length,
		});
		console.log({
			data: paginatedCategories,
			meta: {
				pagination: {
					page: pageNum,
					page_size: pageSizeNum,
					total_pages: totalPages,
					total_items: totalItems,
				},
			},
		});
		// ✅ Response structure matching your ApiResponse<T> interface
		return res.json({
			data: paginatedCategories,
			meta: {
				pagination: {
					page: pageNum,
					page_size: pageSizeNum,
					total_pages: totalPages,
					total_items: totalItems,
				},
			},
		});
	} catch (error) {
		console.error('❌ Error retrieving categories:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// GET /api/v1/admin/config/categories/:id - Get category by ID
server.get('/api/v1/admin/config/categories/:id', (req, res) => {
	try {
		const db = router.db;
		const categoryId = req.params.id;

		if (!isValidUUID(categoryId)) {
			return res.status(400).json({ message: 'Invalid category ID format' });
		}

		const category = db.get('categories').find({ id: categoryId }).value();

		if (!category) {
			return res.status(404).json({ message: 'Category not found' });
		}

		return res.json({ data: category });
	} catch (error) {
		console.error('Error retrieving category:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// POST /api/v1/admin/config/categories - Create new category
server.post('/api/v1/admin/config/categories', (req, res) => {
	try {
		const db = router.db;
		const { name, description, sort_order = 0, is_active = true } = req.body;

		// Validation
		if (!name || name.trim().length === 0) {
			return res.status(400).json({ message: 'Category name is required' });
		}

		if (name.length > 100) {
			return res.status(400).json({ message: 'Category name must be less than 100 characters' });
		}

		if (description && description.length > 500) {
			return res.status(400).json({ message: 'Description must be less than 500 characters' });
		}

		// Check for duplicate names
		const existingCategory = db.get('categories').find({ name: name.trim() }).value();
		if (existingCategory) {
			return res.status(400).json({ message: 'Category name already exists' });
		}

		const newCategory = {
			id: generateUUID(),
			name: name.trim(),
			description: description ? description.trim() : null,
			sort_order: parseInt(sort_order) || 0,
			is_active: Boolean(is_active),
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString(),
		};

		db.get('categories').push(newCategory).write();

		return res.status(201).json({
			message: 'Category created successfully',
			data: newCategory,
		});
	} catch (error) {
		console.error('Error creating category:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// PUT /api/v1/admin/config/categories/:id - Update category
server.put('/api/v1/admin/config/categories/:id', (req, res) => {
	try {
		const db = router.db;
		const categoryId = req.params.id;
		const { name, description, sort_order, is_active } = req.body;

		if (!isValidUUID(categoryId)) {
			return res.status(400).json({ message: 'Invalid category ID format' });
		}

		const existingCategory = db.get('categories').find({ id: categoryId }).value();
		if (!existingCategory) {
			return res.status(404).json({ message: 'Category not found' });
		}

		// Validation
		if (name !== undefined) {
			if (!name || name.trim().length === 0) {
				return res.status(400).json({ message: 'Category name is required' });
			}
			if (name.length > 100) {
				return res.status(400).json({ message: 'Category name must be less than 100 characters' });
			}

			// Check for duplicate names (excluding current category)
			const duplicateCategory = db
				.get('categories')
				.find(cat => cat.name === name.trim() && cat.id !== categoryId)
				.value();
			if (duplicateCategory) {
				return res.status(400).json({ message: 'Category name already exists' });
			}
		}

		if (description !== undefined && description && description.length > 500) {
			return res.status(400).json({ message: 'Description must be less than 500 characters' });
		}

		const updatedData = {
			...existingCategory,
			updated_at: new Date().toISOString(),
		};

		if (name !== undefined) updatedData.name = name.trim();
		if (description !== undefined)
			updatedData.description = description ? description.trim() : null;
		if (sort_order !== undefined) updatedData.sort_order = parseInt(sort_order) || 0;
		if (is_active !== undefined) updatedData.is_active = Boolean(is_active);

		const updatedCategory = db
			.get('categories')
			.find({ id: categoryId })
			.assign(updatedData)
			.write();

		return res.json({
			message: 'Category updated successfully',
			data: updatedCategory,
		});
	} catch (error) {
		console.error('Error updating category:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// DELETE /api/v1/admin/config/categories/:id - Delete category
server.delete('/api/v1/admin/config/categories/:id', (req, res) => {
	try {
		const db = router.db;
		const categoryId = req.params.id;

		if (!isValidUUID(categoryId)) {
			return res.status(400).json({ message: 'Invalid category ID format' });
		}

		const existingCategory = db.get('categories').find({ id: categoryId }).value();
		if (!existingCategory) {
			return res.status(404).json({ message: 'Category not found' });
		}

		// Check if category has associated settings
		const associatedSettings = db.get('settings').filter({ category_id: categoryId }).value();
		if (associatedSettings.length > 0) {
			return res.status(400).json({
				message: 'Cannot delete category with associated settings. Delete the settings first.',
			});
		}

		db.get('categories').remove({ id: categoryId }).write();

		return res.json({ message: 'Category deleted successfully' });
	} catch (error) {
		console.error('Error deleting category:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// ============= SETTINGS ENDPOINTS =============

// GET /api/v1/admin/config/settings - List all settings
server.get('/api/v1/admin/config/settings', (req, res) => {
	try {
		const db = router.db;
		const settings = db.get('settings').value();

		// Parse query parameters
		const {
			category_id,
			key,
			jurisdiction_id,
			is_active,
			sort_by = 'key',
			sort_direction = 'asc',
			page = 1,
			page_size = 10,
		} = req.query;

		let filteredSettings = [...settings];

		// Apply filters
		if (category_id) {
			filteredSettings = filteredSettings.filter(setting => setting.category_id === category_id);
		}

		if (key) {
			filteredSettings = filteredSettings.filter(setting =>
				setting.key.toLowerCase().includes(key.toLowerCase()),
			);
		}

		if (jurisdiction_id) {
			filteredSettings = filteredSettings.filter(
				setting => setting.jurisdiction_id === jurisdiction_id,
			);
		}

		if (is_active !== undefined) {
			const isActiveBoolean = is_active === 'true';
			filteredSettings = filteredSettings.filter(setting => setting.is_active === isActiveBoolean);
		}

		// Sort settings
		filteredSettings.sort((a, b) => {
			let aValue = a[sort_by];
			let bValue = b[sort_by];

			if (sort_by === 'sort_order') {
				aValue = parseInt(aValue) || 0;
				bValue = parseInt(bValue) || 0;
			}

			if (sort_direction === 'desc') {
				return aValue < bValue ? 1 : -1;
			}
			return aValue > bValue ? 1 : -1;
		});

		// Pagination calculations
		const pageNum = parseInt(page);
		const pageSizeNum = parseInt(page_size);
		const totalItems = filteredSettings.length;
		const totalPages = Math.ceil(totalItems / pageSizeNum);
		const startIndex = (pageNum - 1) * pageSizeNum;
		const endIndex = startIndex + pageSizeNum;

		const paginatedSettings = filteredSettings.slice(startIndex, endIndex);

		// Return response in the format expected by frontend
		return res.json({
			data: paginatedSettings, // Direct array of settings
			meta: {
				pagination: {
					current_page: pageNum,
					page_size: pageSizeNum,
					total_items: totalItems,
					total_pages: totalPages,
					has_next_page: pageNum < totalPages,
					has_prev_page: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error retrieving settings:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/admin/config/settings/:id - Get setting by ID
server.get('/api/v1/admin/config/settings/:id', (req, res) => {
	try {
		const db = router.db;
		const settingId = req.params.id;

		if (!isValidUUID(settingId)) {
			return res.status(400).json({ message: 'Invalid setting ID format' });
		}

		const setting = db.get('settings').find({ id: settingId }).value();

		if (!setting) {
			return res.status(404).json({ message: 'Setting not found' });
		}

		return res.json({ data: setting });
	} catch (error) {
		console.error('Error retrieving setting:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/admin/config/settings/key/:key - Get setting by key
server.get('/api/v1/admin/config/settings/key/:key', (req, res) => {
	try {
		const db = router.db;
		const settingKey = req.params.key;
		const { jurisdiction_id } = req.query;

		let query = { key: settingKey };
		if (jurisdiction_id) {
			query.jurisdiction_id = jurisdiction_id;
		}

		const setting = db.get('settings').find(query).value();

		if (!setting) {
			return res.status(404).json({ message: 'Setting not found' });
		}

		return res.json({ data: setting });
	} catch (error) {
		console.error('Error retrieving setting by key:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// POST /api/v1/admin/config/settings - Create new setting
server.post('/api/v1/admin/config/settings', (req, res) => {
	try {
		const db = router.db;
		const {
			category_id,
			key,
			display_name,
			description,
			value_type,
			default_value,
			current_value,
			possible_values,
			validation_pattern,
			is_required = false,
			is_editable = true,
			is_sensitive = false,
			sort_order = 0,
			jurisdiction_id,
			is_active = true,
		} = req.body;

		// Validation
		if (!category_id || !isValidUUID(category_id)) {
			return res.status(400).json({ message: 'Valid category ID is required' });
		}

		if (!key || key.trim().length === 0) {
			return res.status(400).json({ message: 'Setting key is required' });
		}

		if (!/^[a-zA-Z0-9._-]+$/.test(key)) {
			return res.status(400).json({
				message: 'Setting key can only contain letters, numbers, dots, underscores, and hyphens',
			});
		}

		if (!display_name || display_name.trim().length === 0) {
			return res.status(400).json({ message: 'Display name is required' });
		}

		if (
			!value_type ||
			![
				'string',
				'number',
				'boolean',
				'json',
				'array',
				'date',
				'email',
				'url',
				'file',
				'password',
			].includes(value_type)
		) {
			return res.status(400).json({ message: 'Valid value type is required' });
		}

		if (!default_value && default_value !== '') {
			return res.status(400).json({ message: 'Default value is required' });
		}

		// Check if category exists
		const category = db.get('categories').find({ id: category_id }).value();
		if (!category) {
			return res.status(400).json({ message: 'Category not found' });
		}

		// Check for duplicate keys
		const existingKey = db.get('settings').find({ key: key.trim() }).value();
		if (existingKey) {
			return res.status(400).json({ message: 'Setting key already exists' });
		}

		const newSetting = {
			id: generateUUID(),
			category_id,
			category_name: category.name,
			key: key.trim(),
			display_name: display_name.trim(),
			description: description ? description.trim() : null,
			value_type,
			default_value,
			current_value: current_value || null,
			possible_values: possible_values || null,
			validation_pattern: validation_pattern || null,
			is_required: Boolean(is_required),
			is_editable: Boolean(is_editable),
			is_sensitive: Boolean(is_sensitive),
			sort_order: parseInt(sort_order) || 0,
			jurisdiction_id: jurisdiction_id || null,
			jurisdiction_name: null, // Would need to be populated from jurisdiction lookup
			is_active: Boolean(is_active),
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString(),
		};

		db.get('settings').push(newSetting).write();

		return res.status(201).json({
			message: 'Setting created successfully',
			data: newSetting,
		});
	} catch (error) {
		console.error('Error creating setting:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// PUT /api/v1/admin/config/settings/:id - Update setting
server.put('/api/v1/admin/config/settings/:id', (req, res) => {
	try {
		const db = router.db;
		const settingId = req.params.id;
		const updateData = req.body;

		if (!isValidUUID(settingId)) {
			return res.status(400).json({ message: 'Invalid setting ID format' });
		}

		const existingSetting = db.get('settings').find({ id: settingId }).value();
		if (!existingSetting) {
			return res.status(404).json({ message: 'Setting not found' });
		}

		// Validation for category_id if provided
		if (updateData.category_id && !isValidUUID(updateData.category_id)) {
			return res.status(400).json({ message: 'Invalid category ID format' });
		}

		if (updateData.category_id) {
			const category = db.get('categories').find({ id: updateData.category_id }).value();
			if (!category) {
				return res.status(400).json({ message: 'Category not found' });
			}
			updateData.category_name = category.name;
		}

		const updatedData = {
			...existingSetting,
			...updateData,
			updated_at: new Date().toISOString(),
		};

		const updatedSetting = db.get('settings').find({ id: settingId }).assign(updatedData).write();

		return res.json({
			message: 'Setting updated successfully',
			data: updatedSetting,
		});
	} catch (error) {
		console.error('Error updating setting:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// PUT /api/v1/admin/config/settings/:id/value - Update setting value only
server.put('/api/v1/admin/config/settings/:id/value', (req, res) => {
	try {
		const db = router.db;
		const settingId = req.params.id;
		const { value, change_reason } = req.body;

		if (!isValidUUID(settingId)) {
			return res.status(400).json({ message: 'Invalid setting ID format' });
		}

		const existingSetting = db.get('settings').find({ id: settingId }).value();
		if (!existingSetting) {
			return res.status(404).json({ message: 'Setting not found' });
		}

		if (!existingSetting.is_editable) {
			return res.status(400).json({ message: 'This setting is not editable' });
		}

		const updatedData = {
			...existingSetting,
			current_value: value,
			updated_at: new Date().toISOString(),
		};

		const updatedSetting = db.get('settings').find({ id: settingId }).assign(updatedData).write();

		// In a real system, you would log the change with change_reason
		console.log(
			`Setting ${existingSetting.key} updated. Reason: ${change_reason || 'No reason provided'}`,
		);

		return res.json({
			message: 'Setting value updated successfully',
			data: updatedSetting,
		});
	} catch (error) {
		console.error('Error updating setting value:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// PUT /api/v1/admin/config/settings/bulk-update - Bulk update setting values
server.put('/api/v1/admin/config/settings/bulk-update', (req, res) => {
	try {
		const db = router.db;
		const { settings } = req.body;

		if (!settings || !Array.isArray(settings) || settings.length === 0) {
			return res.status(400).json({ message: 'Settings array is required' });
		}

		if (settings.length > 50) {
			return res.status(400).json({ message: 'Cannot update more than 50 settings at once' });
		}

		const updatedSettings = [];
		const errors = [];

		for (const settingUpdate of settings) {
			const { id, value } = settingUpdate;

			if (!isValidUUID(id)) {
				errors.push(`Invalid setting ID format: ${id}`);
				continue;
			}

			const existingSetting = db.get('settings').find({ id }).value();
			if (!existingSetting) {
				errors.push(`Setting not found: ${id}`);
				continue;
			}

			if (!existingSetting.is_editable) {
				errors.push(`Setting is not editable: ${existingSetting.key}`);
				continue;
			}

			const updatedData = {
				...existingSetting,
				current_value: value,
				updated_at: new Date().toISOString(),
			};

			const updatedSetting = db.get('settings').find({ id }).assign(updatedData).write();

			updatedSettings.push(updatedSetting);
		}

		if (errors.length > 0) {
			return res.status(400).json({
				message: 'Some settings could not be updated',
				errors,
				updated_count: updatedSettings.length,
			});
		}

		return res.json({
			message: `Successfully updated ${updatedSettings.length} settings`,
			updated_count: updatedSettings.length,
		});
	} catch (error) {
		console.error('Error bulk updating settings:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// DELETE /api/v1/admin/config/settings/:id - Delete setting
server.delete('/api/v1/admin/config/settings/:id', (req, res) => {
	try {
		const db = router.db;
		const settingId = req.params.id;

		if (!isValidUUID(settingId)) {
			return res.status(400).json({ message: 'Invalid setting ID format' });
		}

		const existingSetting = db.get('settings').find({ id: settingId }).value();
		if (!existingSetting) {
			return res.status(404).json({ message: 'Setting not found' });
		}

		if (!existingSetting.is_editable) {
			return res.status(400).json({ message: 'This setting cannot be deleted' });
		}

		db.get('settings').remove({ id: settingId }).write();

		return res.json({ message: 'Setting deleted successfully' });
	} catch (error) {
		console.error('Error deleting setting:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/admin/config/categories/:id/settings - Get settings by category
server.get('/api/v1/admin/config/categories/:id/settings', (req, res) => {
	try {
		const db = router.db;
		const categoryId = req.params.id;

		if (!isValidUUID(categoryId)) {
			return res.status(400).json({ message: 'Invalid category ID format' });
		}

		const category = db.get('categories').find({ id: categoryId }).value();
		if (!category) {
			return res.status(404).json({ message: 'Category not found' });
		}

		const settings = db.get('settings').filter({ category_id: categoryId }).value();

		return res.json({ data: settings });
	} catch (error) {
		console.error('Error retrieving settings by category:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/admin/config/settings/:id/history - Get setting change history (mock)
server.get('/api/v1/admin/config/settings/:id/history', (req, res) => {
	try {
		const db = router.db;
		const settingId = req.params.id;
		const { page = 1, page_size = 10 } = req.query;

		if (!isValidUUID(settingId)) {
			return res.status(400).json({ message: 'Invalid setting ID format' });
		}

		const setting = db.get('settings').find({ id: settingId }).value();
		if (!setting) {
			return res.status(404).json({ message: 'Setting not found' });
		}

		// Mock history data - in a real system this would come from a change log table
		const mockHistory = [
			{
				id: generateUUID(),
				config_id: settingId,
				config_key: setting.key,
				previous_value: setting.default_value,
				new_value: setting.current_value,
				changed_by: 'user-55',
				changed_by_name: 'user 55',
				changed_at: new Date().toISOString(),
				change_reason: 'Configuration update',
				ip_address: '127.0.0.1',
				jurisdiction_id: setting.jurisdiction_id,
			},
		];

		return res.json({
			data: {
				data: mockHistory,
				total_count: mockHistory.length,
				page: parseInt(page),
				page_size: parseInt(page_size),
			},
		});
	} catch (error) {
		console.error('Error retrieving setting history:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// POST /api/v1/admin/config/initialize - Initialize system configurations (mock)
server.post('/api/v1/admin/config/initialize', (req, res) => {
	try {
		// This would typically create default categories and settings
		// For now, just return success
		return res.json({
			message: 'System configuration initialized successfully',
		});
	} catch (error) {
		console.error('Error initializing system config:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// START  ----------------------- refugee_status_records
// GET /api/v1/refugee-status-records - List & filter refugee status records
server.get('/api/v1/refugee-status-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('refugee_status_records').value() || [];

		const {
			search,
			status,
			country_of_origin_code,
			recognition_date_from,
			recognition_date_to,
			currentCampId,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;

		// Filtering by search on person_id or UNHCR case number
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.person_id && r.person_id.toLowerCase().includes(searchLower)) ||
					(r.unhcr_case_number_enc && r.unhcr_case_number_enc.toLowerCase().includes(searchLower)),
			);
		}
		console.log('recognition_date_from ', recognition_date_from);
		console.log('recognition_date_to ', recognition_date_to);

		if (status) {
			records = records.filter(r => r.status === status);
		}

		if (country_of_origin_code) {
			records = records.filter(r => r.country_code === country_of_origin_code);
			// records = records.filter(r => r.country_of_origin_code === country_of_origin_code);
		}
		if (currentCampId) {
			records = records.filter(r => r.currentCampId === currentCampId);
			// records = records.filter(r => r.country_of_origin_code === country_of_origin_code);
		}

		if (recognition_date_from) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date >= recognition_date_from,
			);
		}

		if (recognition_date_to) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date <= recognition_date_to,
			);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing refugee status records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/refugee-status-records/:id - Get a single refugee status record by ID
server.get('/api/v1/refugee-status-records/:id', (req, res) => {
	try {
		const db = router.db;
		const recordId = req.params.id;

		const record = db.get('refugee_status_records').find({ refugee_status_id: recordId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Record not found' });
		}

		// Split person_name into first/last names (simple approach)
		const nameParts = record.person_name.split(' ');
		const firstName = nameParts[0];
		const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
		const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : undefined;

		// Transform to match frontend structure
		const transformedRecord = {
			refugee_status_id: record.refugee_status_id,
			person: {
				person_id: `person-${record.unhcr_case_number_enc.replace('UNHCR-', '')}`,
				national_id_number: `ID-${record.unhcr_case_number_enc.replace('UNHCR-', '')}`,
				first_name: firstName,
				middle_name: middleName,
				last_name: lastName,
				date_of_birth: '1980-01-01', // Default value
				gender: 'Unknown', // Default value
			},
			unhcr_case_number_enc: record.unhcr_case_number_enc,
			country_of_origin: { name: record.country_of_origin_name },
			status: record.status,
			current_camp: record.current_camp_name ? { name: record.current_camp_name } : undefined,
			recognition_date: record.recognition_date,
			created_at: record.created_at,
			created_by: 'system',
			updated_at: record.created_at, // Same as created_at
			updated_by: 'system',
		};

		return res.json({ data: transformedRecord });
	} catch (error) {
		console.error('Error fetching record:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// server.get('/api/v1/refugee-status-records/:id', (req, res) => {
//   try {
//     const db = router.db;
//     const recordId = req.params.id;

//     const record = db.get('refugee_status_records_details')
//       .find({ refugee_status_id: recordId })
//       .value();

//     if (!record) {
//       return res.status(404).json({ message: 'Record not found' });
//     }

//     // Transform to match interface
//     const responseData = {
//       ...record,
//       country_of_origin: { name: record.country_of_origin_name },
//       current_camp: record.current_camp_name ? { name: record.current_camp_name } : undefined,
//       person: {
//         person_id: record.person.person_id,
//         national_id_number: record.person.national_id_number,
//         first_name: record.person.first_name,
//         middle_name: record.person.middle_name || undefined,
//         last_name: record.person.last_name,
//         date_of_birth: record.person.date_of_birth,
//         gender: record.person.gender
//       }
//     };

//     return res.json({ data: responseData });
//   } catch (error) {
//     console.error('Error fetching record:', error);
//     return res.status(500).json({ message: 'Server error' });
//   }
// });
// GET /api/v1/countries - List all countries
server.get('/api/v1/countries', (req, res) => {
	try {
		const db = router.db;
		const countries = db.get('countries').value() || [];
		return res.json({ data: countries });
	} catch (error) {
		console.error('Error fetching countries:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// GET /api/v1/camps - List all camps
server.get('/api/v1/camps', (req, res) => {
	try {
		const db = router.db;
		const camps = db.get('camps').value() || [];
		return res.json({ data: camps });
	} catch (error) {
		console.error('Error fetching camps:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/refugee-status-records/export - Export refugee status records as CSV or XLSX
server.get('/api/v1/refugee-status-records/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('refugee_status_records').value() || [];

		const {
			format = 'csv',
			status,
			country_of_origin_code,
			recognition_date_from,
			recognition_date_to,
		} = req.query;

		// Apply same filters
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (country_of_origin_code) {
			records = records.filter(r => r.country_of_origin_code === country_of_origin_code);
		}
		if (recognition_date_from) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date >= recognition_date_from,
			);
		}
		if (recognition_date_to) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date <= recognition_date_to,
			);
		}

		// Prepare CSV
		const fields = [
			'refugee_status_id',
			'person_id',
			'unhcr_case_number_enc',
			'country_of_origin_code',
			'status',
			'recognition_date',
			'current_camp_id',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="refugee_status_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			// For mock: just send CSV with XLSX extension
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="refugee_status_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting refugee status records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
////////////////////// End of refugee_status_records APis

server.post('/api/v1/auth/logout', (req, res) => {
	try {
		const db = router.db;
		// Clear the auth data in the database
		// db.unset('auth').write();
		// Remove the authToken cookie
		res.setHeader('Set-Cookie', 'authToken=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');
		return res.status(200).json({ message: 'Logged out successfully' });
	} catch (error) {
		console.error('Logout error:', error);
		return res.status(500).json({ message: 'Server error during logout' });
	}
});
// guardianship-records Apis
// GET /api/v1/guardianship-records - List & filter guardianship records
server.get('/api/v1/guardianship-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('guardianship-records').value() || [];

		const {
			search,
			guardianship_type,
			is_active,
			start_date_from,
			start_date_to,
			page = 1,
			limit = 10,
			sort_by = 'start_date',
			sort_order = 'desc',
		} = req.query;
		console.log('📋 Guardianship Records:', start_date_from);
		console.log('📋 Guardianship Records:', start_date_to);

		// Search by guardian_name or ward_name
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.guardian_name && r.guardian_name.toLowerCase().includes(searchLower)) ||
					(r.ward_name && r.ward_name.toLowerCase().includes(searchLower)),
			);
		}

		// Filter by type
		if (guardianship_type) {
			records = records.filter(r => r.guardianship_type === guardianship_type);
		}

		// Filter by active status (as boolean)
		if (is_active !== undefined) {
			const activeBool = is_active === 'true';
			records = records.filter(r => r.is_active === activeBool);
		}

		// Filter by start_date range
		if (start_date_from) {
			records = records.filter(r => r.start_date && r.start_date >= start_date_from);
		}
		if (start_date_to) {
			records = records.filter(r => r.start_date && r.start_date <= start_date_to);
		}

		// Sort
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: { data: pagedRecords },
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing guardianship records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/guardianship-records/:id - Get a single guardianship record by ID
// GET /api/v1/guardianship-records/:id - Get guardianship by ID with full schema
server.get('/api/v1/guardianship-records/:id', (req, res) => {
	const db = router.db;
	const { id } = req.params;
	const record = db.get('guardianship-records').find({ guardianship_id: id }).value();

	if (!record) {
		return res.status(404).json({ message: 'Guardianship record not found' });
	}

	// Map guardian_name -> guardian_person (PersonSchema)
	const guardian_person = {
		person_id: crypto.randomUUID(),
		national_id_number: 'NIN-' + Math.floor(Math.random() * 1000000),
		first_name: record.guardian_name.split(' ')[0],
		middle_name: null,
		last_name: record.guardian_name.split(' ').slice(1).join(' ') || '',
		date_of_birth: '1980-01-01',
		gender: 'unknown',
		phone_number: null,
		email_address: null,
	};

	// Map ward_name -> ward_person (PersonSchema)
	const ward_person = {
		person_id: crypto.randomUUID(),
		national_id_number: 'NIN-' + Math.floor(Math.random() * 1000000),
		first_name: record.ward_name.split(' ')[0],
		middle_name: null,
		last_name: record.ward_name.split(' ').slice(1).join(' ') || '',
		date_of_birth: '2010-01-01',
		gender: 'unknown',
		phone_number: null,
		email_address: null,
	};

	// Build response in GuardianshipRecordSchema shape
	const result = {
		guardianship_id: record.guardianship_id,
		guardian_person,
		ward_person,
		start_date: record.start_date,
		end_date: record.end_date,
		court_case_number: 'CASE-' + Math.floor(Math.random() * 100000),
		jurisdiction_id: crypto.randomUUID(),
		jurisdiction_name: record.jurisdiction_name,
		guardianship_type: record.guardianship_type,
		is_active: record.is_active,
		notes: null,
		created_at: new Date().toISOString(),
		updated_at: new Date().toISOString(),
	};

	return res.json({ data: result });
});

// GET /api/v1/guardianship-records/export - Export guardianship records as CSV or XLSX
// server.get('/api/v1/guardianship-records/export', (req, res) => {
//   try {
//     const db = router.db;
//     let records = db.get('guardianship-records').value() || [];

//     const {
//       format = 'csv',
//       guardianship_type,
//       is_active,
//       start_date_from,
//       start_date_to
//     } = req.query;

//     // Apply filters (reuse logic)
//     if (guardianship_type) {
//       records = records.filter(r => r.guardianship_type === guardianship_type);
//     }

//     if (is_active !== undefined) {
//       const activeBool = is_active === 'true';
//       records = records.filter(r => r.is_active === activeBool);
//     }

//     if (start_date_from) {
//       records = records.filter(r => r.start_date && r.start_date >= start_date_from);
//     }
//     if (start_date_to) {
//       records = records.filter(r => r.start_date && r.start_date <= start_date_to);
//     }

//     // Prepare export data
//     const fields = [
//       'guardianship_id',
//       'guardian_name',
//       'ward_name',
//       'start_date',
//       'end_date',
//       'jurisdiction_name',
//       'guardianship_type',
//       'is_active'
//     ];
//     const rows = records.map(r =>
//       fields.map(f => (r[f] !== undefined ? r[f] : '')).join(',')
//     );
//     const csv = [fields.join(','), ...rows].join('\r\n');

//     if (format === 'csv') {
//       res.setHeader('Content-Type', 'text/csv');
//       res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.csv"');
//       return res.send(csv);
//     } else if (format === 'xlsx') {
//       // Demo: return CSV content but with .xlsx extension (for real XLSX, use a library)
//       res.setHeader(
//         'Content-Type',
//         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
//       );
//       res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.xlsx"');
//       return res.send(csv);
//     } else {
//       return res.status(400).json({ message: 'Invalid export format' });
//     }
//   } catch (error) {
//     console.error('Error exporting guardianship records:', error);
//     return res.status(500).json({ message: 'Server error' });
//   }
// });

server.get('/api/v1/guardianship-records/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('guardianship-records').value() || [];

		const {
			format = 'csv',
			guardianship_type,
			is_active,
			start_date_from,
			start_date_to,
		} = req.query;

		// Convert string booleans to actual booleans
		const isActiveBool = is_active === 'true' ? true : is_active === 'false' ? false : undefined;

		// Apply filters only if values are provided
		if (guardianship_type) {
			records = records.filter(r => r.guardianship_type === guardianship_type);
		}

		if (isActiveBool !== undefined) {
			records = records.filter(r => r.is_active === isActiveBool);
		}

		if (start_date_from) {
			records = records.filter(r => r.start_date && r.start_date >= start_date_from);
		}

		if (start_date_to) {
			records = records.filter(r => r.start_date && r.start_date <= start_date_to);
		}

		// Prepare export data
		const fields = [
			'guardianship_id',
			'guardian_name',
			'ward_name',
			'start_date',
			'end_date',
			'jurisdiction_name',
			'guardianship_type',
			'is_active',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			// Demo: return CSV content but with .xlsx extension (for real XLSX, use a library)
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting guardianship records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// End Api guardianship-records ------------======================

// ----------------------- adoption_records -----------------------
// GET /api/v1/adoption-records - List & filter adoption records

server.get('/api/v1/adoption-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('adoption-records').value() || [];

		const {
			search,
			jurisdiction_id,
			record_status,
			start_date,
			end_date,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;

		// Filtering: search in child_name, adoptive_parent1_name, adoptive_parent2_name
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.child_name && r.child_name.toLowerCase().includes(searchLower)) ||
					(r.adoptive_parent1_name &&
						r.adoptive_parent1_name.toLowerCase().includes(searchLower)) ||
					(r.adoptive_parent2_name && r.adoptive_parent2_name.toLowerCase().includes(searchLower)),
			);
		}

		// Filter by jurisdiction (if you store it by ID, adjust accordingly)
		if (jurisdiction_id) {
			records = records.filter(r => r.jurisdiction_id === jurisdiction_id);
		}

		// Filter by status
		if (record_status) {
			records = records.filter(r => r.record_status.toLowerCase() === record_status.toLowerCase());
		}

		// Filter by date range
		if (start_date) {
			records = records.filter(r => r.adoption_date && r.adoption_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.adoption_date && r.adoption_date <= end_date);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing adoption records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// ----------------------- adoption_records getById -----------------------
// GET /api/v1/adoption-records/:id

server.get('/api/v1/adoption-records/:id', (req, res) => {
	try {
		const db = router.db;
		const { id } = req.params;

		const record = db.get('adoption-records').find({ adoption_id: id }).value();

		if (!record) {
			return res.status(404).json({ success: false, message: 'Not found', data: null });
		}

		// Map raw JSON to your expected AdoptionRecordSchema shape
		const responseData = {
			adoption_id: record.adoption_id,
			child_person: {
				person_id: 'child-person-id-' + record.adoption_id,
				first_name: record.child_name?.split(' ')[0] || 'Unknown',
				middle_name: null,
				last_name: record.child_name?.split(' ')[1] || '',
				date_of_birth: '2010-01-01',
				gender: 'Female',
				national_id_number: 'CHILD123',
				phone_number: null,
				email_address: null,
			},
			adoptive_parent1_person: {
				person_id: 'parent1-person-id-' + record.adoption_id,
				first_name: record.adoptive_parent1_name?.split(' ')[0] || 'Unknown',
				middle_name: null,
				last_name: record.adoptive_parent1_name?.split(' ')[1] || '',
				date_of_birth: '1980-01-01',
				gender: 'Female',
				national_id_number: 'PARENT1123',
				phone_number: null,
				email_address: null,
			},
			adoptive_parent2_person: record.adoptive_parent2_name
				? {
						person_id: 'parent2-person-id-' + record.adoption_id,
						first_name: record.adoptive_parent2_name?.split(' ')[0] || 'Unknown',
						middle_name: null,
						last_name: record.adoptive_parent2_name?.split(' ')[1] || '',
						date_of_birth: '1982-01-01',
						gender: 'Male',
						national_id_number: 'PARENT2123',
						phone_number: null,
						email_address: null,
				  }
				: null,
			adoption_date: record.adoption_date,
			court_order_number: 'COURT-ORDER-' + record.adoption_id,
			court_order_document_url: `https://example.com/court-order/${record.adoption_id}.pdf`,
			jurisdiction: {
				jurisdiction_id: 'jurisdiction-id-' + record.adoption_id,
				jurisdiction_name: record.jurisdiction_name,
			},
			request: {
				request_id: 'request-id-' + record.adoption_id,
				status: 'Approved',
				requested_at: record.created_at,
				reviewed_at: record.created_at,
			},
			issued_document: {
				document_id: 'document-id-' + record.adoption_id,
				type: 'Adoption Certificate',
				issued_at: record.created_at,
				file_url: `https://example.com/issued-doc/${record.adoption_id}.pdf`,
			},
			record_status: record.record_status,
			annulment_date: null,
			annulment_reason: null,
			created_at: record.created_at,
			created_by: '00000000-0000-0000-0000-000000000001',
			updated_at: record.created_at,
			updated_by: '00000000-0000-0000-0000-000000000001',
			version: 1,
		};

		return res.json({
			success: true,
			message: 'Adoption record retrieved',
			data: responseData,
		});
	} catch (error) {
		console.error('Error fetching adoption record:', error);
		return res.status(500).json({ success: false, message: 'Server error', data: null });
	}
});

// ...existing code...

// POST /api/v1/auth/logout - Log out the current user
server.post('/api/v1/auth/logout', (req, res) => {
	try {
		const db = router.db;
		// Clear the auth data in the database
		// db.unset('auth').write();

		// Remove the authToken cookie
		res.setHeader('Set-Cookie', 'authToken=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');

		return res.status(200).json({ message: 'Logged out successfully' });
	} catch (error) {
		console.error('Logout error:', error);
		return res.status(500).json({ message: 'Server error during logout' });
	}
});

// ...existing code...

// GET /api/v1/nationality-cases - List & filter nationality cases
server.get('/api/v1/nationality-cases', (req, res) => {
	try {
		const db = router.db;
		let cases = db.get('nationality_cases').value() || [];
		console.log('📋 National', cases);
		// Filtering
		const {
			search,
			case_type,
			status,
			decision_date_from,
			decision_date_to,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;
		console.log('📋 National', req.query);
		// Search by person_name or person_id
		if (search) {
			const searchLower = search.toLowerCase();
			cases = cases.filter(
				c =>
					(c.person_name && c.person_name.toLowerCase().includes(searchLower)) ||
					(c.person_id && c.person_id.toLowerCase().includes(searchLower)),
			);
		}
		if (case_type) {
			cases = cases.filter(c => c.case_type === case_type);
		}
		if (status) {
			cases = cases.filter(c => c.status === status);
		}
		if (decision_date_from) {
			cases = cases.filter(c => c.decision_date && c.decision_date >= decision_date_from);
		}
		if (decision_date_to) {
			cases = cases.filter(c => c.decision_date && c.decision_date <= decision_date_to);
		}
		console.log('📋 National', cases.length, 'cases after filtering');
		// Sorting
		cases = cases.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});
		console.log('📋 National sort', cases.length, 'cases after filtering');

		// Pagination
		const total_count = cases.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedCases = cases.slice((pageNum - 1) * pageSize, pageNum * pageSize);
		console.log(pagedCases);
		return res.json({
			data: pagedCases,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing nationality cases:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/nationality-cases/:id - Get a single nationality case by ID
server.get('/api/v1/nationality-cases/:id', (req, res) => {
	try {
		const db = router.db;
		const caseId = req.params.id;
		const nationalityCase = db
			.get('nationality_cases')
			.find({ nationality_case_id: caseId })
			.value();

		if (!nationalityCase) {
			return res.status(404).json({ message: 'Nationality case not found' });
		}

		return res.json({ data: { data: nationalityCase } });
	} catch (error) {
		console.error('Error fetching nationality case:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/nationality-cases/export - Export nationality cases as CSV or XLSX
server.get('/api/v1/nationalitycases/export', (req, res) => {
	try {
		console.log('Exporting');
		const db = router.db;
		let cases = db.get('nationality_cases').value() || [];

		const { format = 'csv', case_type, status, decision_date_from, decision_date_to } = req.query;

		// Apply filters (reuse logic from list endpoint)
		if (case_type) {
			cases = cases.filter(c => c.case_type === case_type);
		}
		if (status) {
			cases = cases.filter(c => c.status === status);
		}
		if (decision_date_from) {
			cases = cases.filter(c => c.decision_date && c.decision_date >= decision_date_from);
		}
		if (decision_date_to) {
			cases = cases.filter(c => c.decision_date && c.decision_date <= decision_date_to);
		}

		// Prepare export data
		const fields = [
			'nationality_case_id',
			'person_id',
			'person_name',
			'case_type',
			'status',
			'decision_date',
			'created_at',
			'updated_at',
		];
		const rows = cases.map(c => fields.map(f => (c[f] !== undefined ? c[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="nationality_cases.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			// For demo: send CSV with .xlsx extension (for real XLSX, use a library like exceljs)
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="nationality_cases.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting nationality cases:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/name-change-records - List & filter name change records
server.get('/api/v1/name-change-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('name_change_records').value() || [];

		const {
			search,
			start_date,
			end_date,
			sort_by = 'change_date',
			sort_order = 'desc',
			page = 1,
			page_size = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.person_full_name && r.person_full_name.toLowerCase().includes(searchLower)) ||
					(r.person_national_id && r.person_national_id.toLowerCase().includes(searchLower)),
			);
		}
		if (start_date) {
			records = records.filter(r => r.change_date && r.change_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.change_date && r.change_date <= end_date);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(page_size, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing name change records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/name-change-records/:id - Get a single name change record by ID
server.get('/api/v1/name-change-records/:id', (req, res) => {
	try {
		const db = router.db;
		const recordId = req.params.id;
		const record = db.get('name_change_records').find({ name_change_id: recordId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Name change record not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching name change record:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/name-change-records/export - Export name change records as CSV or XLSX
server.get('/api/v1/namechangerecords/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('name_change_records').value() || [];

		const { format = 'csv', start_date, end_date, search } = req.query;

		// Filtering (reuse logic)
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.person_full_name && r.person_full_name.toLowerCase().includes(searchLower)) ||
					(r.person_national_id && r.person_national_id.toLowerCase().includes(searchLower)),
			);
		}
		if (start_date) {
			records = records.filter(r => r.change_date && r.change_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.change_date && r.change_date <= end_date);
		}

		// Prepare export data
		const fields = [
			'name_change_id',
			'person_id',
			'person_full_name',
			'person_national_id',
			'previous_first_name',
			'previous_last_name',
			'new_first_name',
			'new_last_name',
			'change_date',
			'reason',
			'supporting_doc_ref',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			console.log('Exporting name change records', csv);
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="name_change_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			// For demo: send CSV with .xlsx extension (for real XLSX, use a library like exceljs)
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="name_change_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting name change records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// List & filter death records
server.get('/api/v1/death-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('death_records').value() || [];

		const {
			search,
			start_date,
			end_date,
			jurisdiction_id,
			sort_by = 'registration_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.deceased &&
						r.deceased.full_name &&
						r.deceased.full_name.toLowerCase().includes(searchLower)) ||
					(r.deceased &&
						r.deceased.national_id &&
						r.deceased.national_id.toLowerCase().includes(searchLower)),
			);
		}
		if (start_date) {
			records = records.filter(r => r.date_of_death && r.date_of_death >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.date_of_death && r.date_of_death <= end_date);
		}
		if (jurisdiction_id) {
			records = records.filter(r => r.jurisdiction && r.jurisdiction.id === jurisdiction_id);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing death records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Get a single death record by ID
server.get('/api/v1/death-records/:id', (req, res) => {
	try {
		const db = router.db;
		const recordId = req.params.id;
		const record = db.get('death_records').find({ death_record_id: recordId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Death record not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching death record:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Export death records as CSV or XLSX
server.get('/api/v1/deathrecords/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('death_records').value() || [];

		const {
			format = 'csv',
			start_date,
			end_date,
			search,
			jurisdiction_id,
			death_record_id,
		} = req.query;

		// If exporting a single record as PDF (certificate)
		if (format === 'pdf' && death_record_id) {
			const record = records.find(r => r.death_record_id === death_record_id);
			if (!record) {
				return res.status(404).json({ message: 'Death record not found' });
			}
			// For demo: return a simple PDF buffer or a dummy string as PDF
			const pdfBuffer = Buffer.from(`Death Certificate for ${record.deceased.full_name}`, 'utf-8');
			res.setHeader('Content-Type', 'application/pdf');
			res.setHeader(
				'Content-Disposition',
				`attachment; filename="death_certificate_${death_record_id}.pdf"`,
			);
			return res.send(pdfBuffer);
		}

		// Filtering (reuse logic)
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.deceased &&
						r.deceased.full_name &&
						r.deceased.full_name.toLowerCase().includes(searchLower)) ||
					(r.deceased &&
						r.deceased.national_id &&
						r.deceased.national_id.toLowerCase().includes(searchLower)),
			);
		}
		if (start_date) {
			records = records.filter(r => r.date_of_death && r.date_of_death >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.date_of_death && r.date_of_death <= end_date);
		}
		if (jurisdiction_id) {
			records = records.filter(r => r.jurisdiction && r.jurisdiction.id === jurisdiction_id);
		}

		// Prepare export data for CSV/XLSX
		const fields = [
			'death_record_id',
			'deceased.full_name',
			'deceased.national_id',
			'date_of_death',
			'registration_date',
			'jurisdiction_name',
		];
		const rows = records.map(r =>
			[
				r.death_record_id,
				r.deceased?.full_name,
				r.deceased?.national_id,
				r.date_of_death,
				r.registration_date,
				r.jurisdiction_name,
			].join(','),
		);
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="death_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="death_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting death records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// List & filter marriage records
server.get('/api/v1/marriage-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('marriage_records').value() || [];

		const {
			search,
			status,
			marriage_date_from,
			marriage_date_to,
			sort_by = 'marriage_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.spouse1 &&
						r.spouse1.full_name &&
						r.spouse1.full_name.toLowerCase().includes(searchLower)) ||
					(r.spouse2 &&
						r.spouse2.full_name &&
						r.spouse2.full_name.toLowerCase().includes(searchLower)),
			);
		}
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (marriage_date_from) {
			records = records.filter(r => r.marriage_date && r.marriage_date >= marriage_date_from);
		}
		if (marriage_date_to) {
			records = records.filter(r => r.marriage_date && r.marriage_date <= marriage_date_to);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing marriage records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Get a single marriage record by ID
server.get('/api/v1/marriage-records/:id', (req, res) => {
	try {
		const db = router.db;
		const recordId = req.params.id;
		const record = db.get('marriage_records').find({ marriage_id: recordId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Marriage record not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching marriage record:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Export marriage records as CSV/XLSX or single record as PDF
server.get('/api/v1/marriagerecords/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('marriage_records').value() || [];

		const {
			format = 'csv',
			status,
			marriage_date_from,
			marriage_date_to,
			marriage_record_id,
		} = req.query;

		// If exporting a single record as PDF (certificate)
		if (format === 'pdf' && marriage_record_id) {
			const record = records.find(r => r.marriage_id === marriage_record_id);
			if (!record) {
				return res.status(404).json({ message: 'Marriage record not found' });
			}
			// For demo: return a simple PDF buffer or a dummy string as PDF
			const pdfBuffer = Buffer.from(
				`Marriage Certificate for ${record.spouse1.full_name} & ${record.spouse2.full_name}`,
				'utf-8',
			);
			res.setHeader('Content-Type', 'application/pdf');
			res.setHeader(
				'Content-Disposition',
				`attachment; filename="marriage_certificate_${marriage_record_id}.pdf"`,
			);
			return res.send(pdfBuffer);
		}

		// Filtering (reuse logic)
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (marriage_date_from) {
			records = records.filter(r => r.marriage_date && r.marriage_date >= marriage_date_from);
		}
		if (marriage_date_to) {
			records = records.filter(r => r.marriage_date && r.marriage_date <= marriage_date_to);
		}

		// Prepare export data for CSV/XLSX
		const fields = [
			'marriage_id',
			'spouse1_name',
			'spouse2_name',
			'status',
			'marriage_date',
			'marriage_place',
			'certificate_number',
			'registration_date',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r =>
			[
				r.marriage_id,
				r.spouse1?.full_name,
				r.spouse2?.full_name,
				r.status,
				r.marriage_date,
				r.marriage_place,
				r.certificate_number,
				r.registration_date,
				r.created_at,
				r.updated_at,
			].join(','),
		);
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="marriage_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="marriage_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting marriage records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// List & filter birth records
server.get('/api/v1/birth-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('birth_records').value() || [];

		const {
			search,
			jurisdiction_id,
			gender,
			start_date,
			end_date,
			sort_by = 'registration_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.child &&
						r.child.first_name &&
						r.child.first_name.toLowerCase().includes(searchLower)) ||
					(r.child && r.child.last_name && r.child.last_name.toLowerCase().includes(searchLower)) ||
					(r.child &&
						r.child.national_id_number &&
						r.child.national_id_number.toLowerCase().includes(searchLower)),
			);
		}
		if (jurisdiction_id) {
			records = records.filter(
				r => r.jurisdiction && r.jurisdiction.jurisdiction_id === jurisdiction_id,
			);
		}
		if (gender) {
			records = records.filter(r => r.gender === gender);
		}
		if (start_date) {
			records = records.filter(r => r.registration_date && r.registration_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.registration_date && r.registration_date <= end_date);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords.map(r => ({
				birth_record_id: r.birth_record_id,
				child_name: `${r.child.first_name} ${r.child.last_name}`,
				national_id: r.child.national_id_number,
				date_of_birth: r.date_of_birth,
				registration_date: r.registration_date,
			})),
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing birth records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Get a single birth record by ID
server.get('/api/v1/birth-records/:id', (req, res) => {
	try {
		const db = router.db;
		const recordId = req.params.id;
		const record = db.get('birth_records').find({ birth_record_id: recordId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Birth record not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching birth record:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Export birth records as CSV/XLSX or single record as PDF
server.get('/api/v1/birthrecords/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('birth_records').value() || [];

		const {
			format = 'csv',
			jurisdiction_id,
			gender,
			start_date,
			end_date,
			birth_record_id,
		} = req.query;

		// If exporting a single record as PDF (certificate)
		if (format === 'pdf' && birth_record_id) {
			const record = records.find(r => r.birth_record_id === birth_record_id);
			if (!record) {
				return res.status(404).json({ message: 'Birth record not found' });
			}
			// For demo: return a simple PDF buffer or a dummy string as PDF
			const pdfBuffer = Buffer.from(
				`Birth Certificate for ${record.child.first_name} ${record.child.last_name}`,
				'utf-8',
			);
			res.setHeader('Content-Type', 'application/pdf');
			res.setHeader(
				'Content-Disposition',
				`attachment; filename="birth_certificate_${birth_record_id}.pdf"`,
			);
			return res.send(pdfBuffer);
		}

		// Filtering (reuse logic)
		if (jurisdiction_id) {
			records = records.filter(
				r => r.jurisdiction && r.jurisdiction.jurisdiction_id === jurisdiction_id,
			);
		}
		if (gender) {
			records = records.filter(r => r.gender === gender);
		}
		if (start_date) {
			records = records.filter(r => r.registration_date && r.registration_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.registration_date && r.registration_date <= end_date);
		}

		// Prepare export data for CSV/XLSX
		const fields = [
			'birth_record_id',
			'child_name',
			'national_id',
			'date_of_birth',
			'registration_date',
		];
		const rows = records.map(r =>
			[
				r.birth_record_id,
				`${r.child.first_name} ${r.child.last_name}`,
				r.child.national_id_number,
				r.date_of_birth,
				r.registration_date,
			].join(','),
		);
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="birth_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="birth_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting birth records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// START  ----------------------- refugee_status_records
// GET /api/v1/refugee-status-records - List & filter refugee status records
server.get('/api/v1/refugee-status-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('refugee_status_records').value() || [];

		const {
			search,
			status,
			country_of_origin_code,
			recognition_date_from,
			recognition_date_to,
			currentCampId,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;

		// Filtering by search on person_id or UNHCR case number
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.person_id && r.person_id.toLowerCase().includes(searchLower)) ||
					(r.unhcr_case_number_enc && r.unhcr_case_number_enc.toLowerCase().includes(searchLower)),
			);
		}
		console.log('recognition_date_from ', recognition_date_from);
		console.log('recognition_date_to ', recognition_date_to);

		if (status) {
			records = records.filter(r => r.status === status);
		}

		if (country_of_origin_code) {
			records = records.filter(r => r.country_code === country_of_origin_code);
			// records = records.filter(r => r.country_of_origin_code === country_of_origin_code);
		}
		if (currentCampId) {
			records = records.filter(r => r.currentCampId === currentCampId);
			// records = records.filter(r => r.country_of_origin_code === country_of_origin_code);
		}

		if (recognition_date_from) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date >= recognition_date_from,
			);
		}

		if (recognition_date_to) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date <= recognition_date_to,
			);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing refugee status records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/refugee-status-records/:id - Get a single refugee status record by ID
server.get('/api/v1/refugee-status-records/:id', (req, res) => {
	try {
		const db = router.db;
		const recordId = req.params.id;

		const record = db.get('refugee_status_records').find({ refugee_status_id: recordId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Record not found' });
		}

		// Split person_name into first/last names (simple approach)
		const nameParts = record.person_name.split(' ');
		const firstName = nameParts[0];
		const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
		const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : undefined;

		// Transform to match frontend structure
		const transformedRecord = {
			refugee_status_id: record.refugee_status_id,
			person: {
				person_id: `person-${record.unhcr_case_number_enc.replace('UNHCR-', '')}`,
				national_id_number: `ID-${record.unhcr_case_number_enc.replace('UNHCR-', '')}`,
				first_name: firstName,
				middle_name: middleName,
				last_name: lastName,
				date_of_birth: '1980-01-01', // Default value
				gender: 'Unknown', // Default value
			},
			unhcr_case_number_enc: record.unhcr_case_number_enc,
			country_of_origin: { name: record.country_of_origin_name },
			status: record.status,
			current_camp: record.current_camp_name ? { name: record.current_camp_name } : undefined,
			recognition_date: record.recognition_date,
			created_at: record.created_at,
			created_by: 'system',
			updated_at: record.created_at, // Same as created_at
			updated_by: 'system',
		};

		return res.json({ data: transformedRecord });
	} catch (error) {
		console.error('Error fetching record:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// server.get('/api/v1/refugee-status-records/:id', (req, res) => {
//   try {
//     const db = router.db;
//     const recordId = req.params.id;

//     const record = db.get('refugee_status_records_details')
//       .find({ refugee_status_id: recordId })
//       .value();

//     if (!record) {
//       return res.status(404).json({ message: 'Record not found' });
//     }

//     // Transform to match interface
//     const responseData = {
//       ...record,
//       country_of_origin: { name: record.country_of_origin_name },
//       current_camp: record.current_camp_name ? { name: record.current_camp_name } : undefined,
//       person: {
//         person_id: record.person.person_id,
//         national_id_number: record.person.national_id_number,
//         first_name: record.person.first_name,
//         middle_name: record.person.middle_name || undefined,
//         last_name: record.person.last_name,
//         date_of_birth: record.person.date_of_birth,
//         gender: record.person.gender
//       }
//     };

//     return res.json({ data: responseData });
//   } catch (error) {
//     console.error('Error fetching record:', error);
//     return res.status(500).json({ message: 'Server error' });
//   }
// });
// GET /api/v1/countries - List all countries
server.get('/api/v1/countries', (req, res) => {
	try {
		const db = router.db;
		const countries = db.get('countries').value() || [];
		return res.json({ data: countries });
	} catch (error) {
		console.error('Error fetching countries:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// GET /api/v1/camps - List all camps
server.get('/api/v1/camps', (req, res) => {
	try {
		const db = router.db;
		const camps = db.get('camps').value() || [];
		return res.json({ data: camps });
	} catch (error) {
		console.error('Error fetching camps:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/refugee-status-records/export - Export refugee status records as CSV or XLSX
server.get('/api/v1/refugee-status-records/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('refugee_status_records').value() || [];

		const {
			format = 'csv',
			status,
			country_of_origin_code,
			recognition_date_from,
			recognition_date_to,
		} = req.query;

		// Apply same filters
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (country_of_origin_code) {
			records = records.filter(r => r.country_of_origin_code === country_of_origin_code);
		}
		if (recognition_date_from) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date >= recognition_date_from,
			);
		}
		if (recognition_date_to) {
			records = records.filter(
				r => r.recognition_date && r.recognition_date <= recognition_date_to,
			);
		}

		// Prepare CSV
		const fields = [
			'refugee_status_id',
			'person_id',
			'unhcr_case_number_enc',
			'country_of_origin_code',
			'status',
			'recognition_date',
			'current_camp_id',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="refugee_status_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			// For mock: just send CSV with XLSX extension
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="refugee_status_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting refugee status records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
////////////////////// End of refugee_status_records APis

server.post('/api/v1/auth/logout', (req, res) => {
	try {
		const db = router.db;
		// Clear the auth data in the database
		// db.unset('auth').write();
		// Remove the authToken cookie
		res.setHeader('Set-Cookie', 'authToken=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');
		return res.status(200).json({ message: 'Logged out successfully' });
	} catch (error) {
		console.error('Logout error:', error);
		return res.status(500).json({ message: 'Server error during logout' });
	}
});
// guardianship-records Apis
// GET /api/v1/guardianship-records - List & filter guardianship records
server.get('/api/v1/guardianship-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('guardianship-records').value() || [];
		console.log('📋 Guardianship Records:', req.query);

		const {
			search,
			guardianship_type,
			is_active,
			start_date_from,
			start_date_to,
			page = 1,
			limit = 10,
			sort_by = 'start_date',
			sort_order = 'desc',
		} = req.query;

		// Search by guardian_name or ward_name
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.guardian_name && r.guardian_name.toLowerCase().includes(searchLower)) ||
					(r.ward_name && r.ward_name.toLowerCase().includes(searchLower)),
			);
		}

		// Filter by type
		if (guardianship_type) {
			records = records.filter(r => r.guardianship_type === guardianship_type);
		}

		// Filter by active status (as boolean)
		if (is_active !== undefined) {
			const activeBool = is_active === 'true';
			records = records.filter(r => r.is_active === activeBool);
		}

		// Filter by start_date range
		if (start_date_from) {
			records = records.filter(r => r.start_date && r.start_date >= start_date_from);
		}
		if (start_date_to) {
			records = records.filter(r => r.start_date && r.start_date <= start_date_to);
		}

		// Sort
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: { data: pagedRecords },
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing guardianship records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/guardianship-records/:id - Get a single guardianship record by ID
// GET /api/v1/guardianship-records/:id - Get guardianship by ID with full schema
server.get('/api/v1/guardianship-records/:id', (req, res) => {
	const db = router.db;
	const { id } = req.params;
	const record = db.get('guardianship-records').find({ guardianship_id: id }).value();

	if (!record) {
		return res.status(404).json({ message: 'Guardianship record not found' });
	}

	// Map guardian_name -> guardian_person (PersonSchema)
	const guardian_person = {
		person_id: crypto.randomUUID(),
		national_id_number: 'NIN-' + Math.floor(Math.random() * 1000000),
		first_name: record.guardian_name.split(' ')[0],
		middle_name: null,
		last_name: record.guardian_name.split(' ').slice(1).join(' ') || '',
		date_of_birth: '1980-01-01',
		gender: 'unknown',
		phone_number: null,
		email_address: null,
	};

	// Map ward_name -> ward_person (PersonSchema)
	const ward_person = {
		person_id: crypto.randomUUID(),
		national_id_number: 'NIN-' + Math.floor(Math.random() * 1000000),
		first_name: record.ward_name.split(' ')[0],
		middle_name: null,
		last_name: record.ward_name.split(' ').slice(1).join(' ') || '',
		date_of_birth: '2010-01-01',
		gender: 'unknown',
		phone_number: null,
		email_address: null,
	};

	// Build response in GuardianshipRecordSchema shape
	const result = {
		guardianship_id: record.guardianship_id,
		guardian_person,
		ward_person,
		start_date: record.start_date,
		end_date: record.end_date,
		court_case_number: 'CASE-' + Math.floor(Math.random() * 100000),
		jurisdiction_id: crypto.randomUUID(),
		jurisdiction_name: record.jurisdiction_name,
		guardianship_type: record.guardianship_type,
		is_active: record.is_active,
		notes: null,
		created_at: new Date().toISOString(),
		updated_at: new Date().toISOString(),
	};

	return res.json({ data: result });
});

// GET /api/v1/guardianship-records/export - Export guardianship records as CSV or XLSX
// server.get('/api/v1/guardianship-records/export', (req, res) => {
//   try {
//     const db = router.db;
//     let records = db.get('guardianship-records').value() || [];

//     const {
//       format = 'csv',
//       guardianship_type,
//       is_active,
//       start_date_from,
//       start_date_to
//     } = req.query;

//     // Apply filters (reuse logic)
//     if (guardianship_type) {
//       records = records.filter(r => r.guardianship_type === guardianship_type);
//     }

//     if (is_active !== undefined) {
//       const activeBool = is_active === 'true';
//       records = records.filter(r => r.is_active === activeBool);
//     }

//     if (start_date_from) {
//       records = records.filter(r => r.start_date && r.start_date >= start_date_from);
//     }
//     if (start_date_to) {
//       records = records.filter(r => r.start_date && r.start_date <= start_date_to);
//     }

//     // Prepare export data
//     const fields = [
//       'guardianship_id',
//       'guardian_name',
//       'ward_name',
//       'start_date',
//       'end_date',
//       'jurisdiction_name',
//       'guardianship_type',
//       'is_active'
//     ];
//     const rows = records.map(r =>
//       fields.map(f => (r[f] !== undefined ? r[f] : '')).join(',')
//     );
//     const csv = [fields.join(','), ...rows].join('\r\n');

//     if (format === 'csv') {
//       res.setHeader('Content-Type', 'text/csv');
//       res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.csv"');
//       return res.send(csv);
//     } else if (format === 'xlsx') {
//       // Demo: return CSV content but with .xlsx extension (for real XLSX, use a library)
//       res.setHeader(
//         'Content-Type',
//         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
//       );
//       res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.xlsx"');
//       return res.send(csv);
//     } else {
//       return res.status(400).json({ message: 'Invalid export format' });
//     }
//   } catch (error) {
//     console.error('Error exporting guardianship records:', error);
//     return res.status(500).json({ message: 'Server error' });
//   }
// });

server.get('/api/v1/guardianship-records/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('guardianship-records').value() || [];

		const {
			format = 'csv',
			guardianship_type,
			is_active,
			start_date_from,
			start_date_to,
		} = req.query;

		// Convert string booleans to actual booleans
		const isActiveBool = is_active === 'true' ? true : is_active === 'false' ? false : undefined;

		// Apply filters only if values are provided
		if (guardianship_type) {
			records = records.filter(r => r.guardianship_type === guardianship_type);
		}

		if (isActiveBool !== undefined) {
			records = records.filter(r => r.is_active === isActiveBool);
		}

		if (start_date_from) {
			records = records.filter(r => r.start_date && r.start_date >= start_date_from);
		}

		if (start_date_to) {
			records = records.filter(r => r.start_date && r.start_date <= start_date_to);
		}

		// Prepare export data
		const fields = [
			'guardianship_id',
			'guardian_name',
			'ward_name',
			'start_date',
			'end_date',
			'jurisdiction_name',
			'guardianship_type',
			'is_active',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			// Demo: return CSV content but with .xlsx extension (for real XLSX, use a library)
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="guardianship_records.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting guardianship records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// End Api guardianship-records ------------======================

// ----------------------- adoption_records -----------------------
// GET /api/v1/adoption-records - List & filter adoption records

server.get('/api/v1/adoption-records', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('adoption-records').value() || [];

		const {
			search,
			jurisdiction_id,
			record_status,
			start_date,
			end_date,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;

		// Filtering: search in child_name, adoptive_parent1_name, adoptive_parent2_name
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.child_name && r.child_name.toLowerCase().includes(searchLower)) ||
					(r.adoptive_parent1_name &&
						r.adoptive_parent1_name.toLowerCase().includes(searchLower)) ||
					(r.adoptive_parent2_name && r.adoptive_parent2_name.toLowerCase().includes(searchLower)),
			);
		}

		// Filter by jurisdiction (if you store it by ID, adjust accordingly)
		if (jurisdiction_id) {
			records = records.filter(r => r.jurisdiction_id === jurisdiction_id);
		}

		// Filter by status
		if (record_status) {
			records = records.filter(r => r.record_status.toLowerCase() === record_status.toLowerCase());
		}

		// Filter by date range
		if (start_date) {
			records = records.filter(r => r.adoption_date && r.adoption_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.adoption_date && r.adoption_date <= end_date);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing adoption records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// ----------------------- adoption_records getById -----------------------
// GET /api/v1/adoption-records/:id

server.get('/api/v1/adoption-records/:id', (req, res) => {
	try {
		const db = router.db;
		const { id } = req.params;

		const record = db.get('adoption-records').find({ adoption_id: id }).value();

		if (!record) {
			return res.status(404).json({ success: false, message: 'Not found', data: null });
		}

		// Map raw JSON to your expected AdoptionRecordSchema shape
		const responseData = {
			adoption_id: record.adoption_id,
			child_person: {
				person_id: 'child-person-id-' + record.adoption_id,
				first_name: record.child_name?.split(' ')[0] || 'Unknown',
				middle_name: null,
				last_name: record.child_name?.split(' ')[1] || '',
				date_of_birth: '2010-01-01',
				gender: 'Female',
				national_id_number: 'CHILD123',
				phone_number: null,
				email_address: null,
			},
			adoptive_parent1_person: {
				person_id: 'parent1-person-id-' + record.adoption_id,
				first_name: record.adoptive_parent1_name?.split(' ')[0] || 'Unknown',
				middle_name: null,
				last_name: record.adoptive_parent1_name?.split(' ')[1] || '',
				date_of_birth: '1980-01-01',
				gender: 'Female',
				national_id_number: 'PARENT1123',
				phone_number: null,
				email_address: null,
			},
			adoptive_parent2_person: record.adoptive_parent2_name
				? {
						person_id: 'parent2-person-id-' + record.adoption_id,
						first_name: record.adoptive_parent2_name?.split(' ')[0] || 'Unknown',
						middle_name: null,
						last_name: record.adoptive_parent2_name?.split(' ')[1] || '',
						date_of_birth: '1982-01-01',
						gender: 'Male',
						national_id_number: 'PARENT2123',
						phone_number: null,
						email_address: null,
				  }
				: null,
			adoption_date: record.adoption_date,
			court_order_number: 'COURT-ORDER-' + record.adoption_id,
			court_order_document_url: `https://example.com/court-order/${record.adoption_id}.pdf`,
			jurisdiction: {
				jurisdiction_id: 'jurisdiction-id-' + record.adoption_id,
				jurisdiction_name: record.jurisdiction_name,
			},
			request: {
				request_id: 'request-id-' + record.adoption_id,
				status: 'Approved',
				requested_at: record.created_at,
				reviewed_at: record.created_at,
			},
			issued_document: {
				document_id: 'document-id-' + record.adoption_id,
				type: 'Adoption Certificate',
				issued_at: record.created_at,
				file_url: `https://example.com/issued-doc/${record.adoption_id}.pdf`,
			},
			record_status: record.record_status,
			annulment_date: null,
			annulment_reason: null,
			created_at: record.created_at,
			created_by: '00000000-0000-0000-0000-000000000001',
			updated_at: record.created_at,
			updated_by: '00000000-0000-0000-0000-000000000001',
			version: 1,
		};

		return res.json({
			success: true,
			message: 'Adoption record retrieved',
			data: responseData,
		});
	} catch (error) {
		console.error('Error fetching adoption record:', error);
		return res.status(500).json({ success: false, message: 'Server error', data: null });
	}
});

server.get('/api/v1/land-parcels', (req, res) => {
	try {
		const db = router.db;
		let parcels = db.get('land_parcels').value() || [];

		const {
			search,
			registration_status,
			jurisdiction_id,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;

		// Search filter on upi or location_description
		if (search) {
			const searchLower = search.toLowerCase();
			parcels = parcels.filter(
				p =>
					(p.upi && p.upi.toLowerCase().includes(searchLower)) ||
					(p.location_description && p.location_description.toLowerCase().includes(searchLower)),
			);
		}

		// Filter by registration_status
		if (registration_status) {
			parcels = parcels.filter(
				p => p.registration_status.toLowerCase() === registration_status.toLowerCase(),
			);
		}

		// Filter by jurisdiction_id
		if (jurisdiction_id) {
			parcels = parcels.filter(p => p.jurisdiction_id === jurisdiction_id);
		}

		// Sort records
		parcels = parcels.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = parcels.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedParcels = parcels.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedParcels,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing land parcels:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/land-parcels/:id', (req, res) => {
	try {
		const db = router.db;
		const parcelId = req.params.id;

		// Fetch parcel from db
		const parcel = db.get('land_parcels').find({ parcel_id: parcelId }).value();

		if (!parcel) {
			return res.status(404).json({ success: false, message: 'Parcel not found', data: null });
		}

		// Mocked jurisdiction info (hardcoded)
		const mockJurisdiction = {
			jurisdiction_id: 'mock-jurisdiction-id-' + parcel.parcel_id,
			jurisdiction_name: parcel.jurisdiction_name || 'Mock Jurisdiction',
			jurisdiction_code: 'JUR-' + parcel.parcel_id.slice(0, 4),
			jurisdiction_type: 'District',
			parent_id: null,
			is_active: true,
		};

		// Mocked land title (only if parcel.current_title_id exists)
		const mockLandTitle = parcel.current_title_id
			? {
					title_id: parcel.current_title_id,
					title_number: 'LT-' + parcel.current_title_id.slice(0, 6),
					owner_person_id: null,
					owner_org_id: null,
					ownership_type: 'Freehold',
					issue_date: '2022-01-01',
					status: 'Active',
			  }
			: null;

		const responseData = {
			parcel_id: parcel.parcel_id,
			upi: parcel.upi,
			location_description: parcel.location_description,
			area_sqm: parcel.area_sqm,
			boundary_data_ref: parcel.boundary_data_ref ?? null,
			current_title_id: parcel.current_title_id ?? null,
			registration_status: parcel.registration_status,
			created_at: parcel.created_at,
			updated_at: parcel.updated_at,
			jurisdiction: mockJurisdiction,
			land_title: mockLandTitle,
		};

		return res.json({
			success: true,
			message: 'Land parcel retrieved',
			data: responseData,
		});
	} catch (error) {
		console.error('Error fetching land parcel:', error);
		return res.status(500).json({ success: false, message: 'Server error', data: null });
	}
});

server.get('/api/v1/condominiums', (req, res) => {
	try {
		const db = router.db;
		let condos = db.get('condominiums').value() || [];

		const {
			search,
			city,
			base_parcel_upi,
			jurisdiction_id,
			page = 1,
			limit = 10,
			sort_by = 'created_at',
			sort_order = 'desc',
		} = req.query;

		// Search filter on name or address_line1
		if (search) {
			const searchLower = search.toLowerCase();
			condos = condos.filter(
				c =>
					(c.name && c.name.toLowerCase().includes(searchLower)) ||
					(c.address_line1 && c.address_line1.toLowerCase().includes(searchLower)),
			);
		}

		// Filter by city
		if (city) {
			condos = condos.filter(c => c.city.toLowerCase() === city.toLowerCase());
		}

		if (jurisdiction_id) {
			condos = condos.filter(r => r.jurisdiction_id === jurisdiction_id);
		}
		// Filter by base_parcel_upi
		if (base_parcel_upi) {
			condos = condos.filter(c => c.base_parcel_upi === base_parcel_upi);
		}

		// Sort records
		condos = condos.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = condos.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedCondos = condos.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedCondos,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing condominiums:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/condominiums/:id', (req, res) => {
	try {
		const db = router.db;
		const condominiumId = req.params.id;

		// Find the condominium
		const condo = db.get('condominiums').find({ condominium_id: condominiumId }).value();

		if (!condo) {
			return res.status(404).json({ message: 'Condominium not found' });
		}

		// CORRECTED: Match by upi field instead of parcel_id
		const baseParcelRecord = db
			.get('land_parcels')
			.find({ upi: condo.base_parcel_upi }) // Match UPI to UPI
			.value();

		if (!baseParcelRecord) {
			return res.status(404).json({ message: 'Base parcel not found' });
		}

		// Use actual parcel data from database
		const baseParcel = {
			parcel_id: baseParcelRecord.parcel_id,
			upi: baseParcelRecord.upi,
			location_description: baseParcelRecord.location_description,
			area_sqm: baseParcelRecord.area_sqm,
			registration_status: baseParcelRecord.registration_status,
		};

		// REST OF THE CODE REMAINS UNCHANGED
		const address = {
			address_id: `addr_${condo.condominium_id}`,
			address_line1: condo.address_line1,
			address_line2: null,
			city: condo.city,
			state_province: 'Banaadir',
			postal_code: '001',
			country_code: 'SO',
			latitude: 2.0469,
			longitude: 45.3182,
		};

		const units = Array.from({ length: condo.total_units }, (_, i) => ({
			unit_id: `unit_${condo.condominium_id}_${i + 1}`,
			unit_number: `UNIT-${i + 100}`,
			parcel_id: baseParcelRecord.parcel_id,
			parcel_upi: `${condo.base_parcel_upi}-UNIT${i + 1}`,
			area_sqm: 100 + i * 5,
			created_at: new Date(Date.now() - i * 86400000).toISOString(),
		}));

		const response = {
			condominium_id: condo.condominium_id,
			name: condo.name,
			address_id: address.address_id,
			base_parcel_id: baseParcel.parcel_id,
			registration_date: condo.registration_date,
			created_at: condo.created_at,
			updated_at: condo.updated_at,
			units: units,
			address: address,
			base_parcel: baseParcel,
		};

		return res.json({
			success: true,
			message: 'condominiums record retrieved',
			data: response,
		});
	} catch (error) {
		console.error('Error fetching condominium details:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/services', (req, res) => {
	try {
		const db = router.db;
		const servicesData = db.get('services').value();

		// Pagination and filtering (optional, but recommended)
		const { page = 1, pageSize = 20, search, category, jurisdiction_level, status } = req.query;
		let filtered = [...servicesData];

		// Filtering logic
		if (search) {
			filtered = filtered.filter(
				s =>
					s.name.toLowerCase().includes(search.toLowerCase()) ||
					s.code.toLowerCase().includes(search.toLowerCase()),
			);
		}
		if (category && category !== 'all') {
			filtered = filtered.filter(s => s.category === category);
		}
		if (jurisdiction_level && jurisdiction_level !== 'all') {
			filtered = filtered.filter(s => s.applicable_jurisdiction_level === jurisdiction_level);
		}
		if (status && status !== 'all') {
			filtered = filtered.filter(s => s.is_active === (status === 'active'));
		}

		// Pagination
		const pageNum = parseInt(page, 10);
		const pageSizeNum = parseInt(pageSize, 10);
		const total = filtered.length;
		const paginated = filtered.slice((pageNum - 1) * pageSizeNum, pageNum * pageSizeNum);

		return res.json({
			services: paginated,
			total,
			page: pageNum,
			pageSize: pageSizeNum,
		});
	} catch (error) {
		console.error('Error retrieving services data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-titles - List & filter land titles
server.get('/api/v1/land-property/land-titles', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('land_titles').value() || [];

		const {
			search,
			status,
			title_type,
			start_date,
			end_date,
			sort_by = 'registration_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.title_number && r.title_number.toLowerCase().includes(searchLower)) ||
					(r.owner_person_id && r.owner_person_id.toLowerCase().includes(searchLower)) ||
					(r.owner_org_id && r.owner_org_id.toLowerCase().includes(searchLower)),
			);
		}
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (title_type) {
			records = records.filter(r => r.title_type === title_type);
		}
		if (start_date) {
			records = records.filter(r => r.registration_date && r.registration_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.registration_date && r.registration_date <= end_date);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing land titles:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-titles/:id - Get a single land title by ID
server.get('/api/v1/land-property/land-titles/:id', (req, res) => {
	try {
		const db = router.db;
		const titleId = req.params.id;
		const record = db.get('land_titles').find({ title_id: titleId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Land title not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching land title:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/landtitles/export - Export land titles as CSV or XLSX
server.get('/api/v1/land-property/landtitles/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('land_titles').value() || [];

		const { format = 'csv', search, status, title_type, start_date, end_date } = req.query;

		// Filtering (reuse logic)
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.title_number && r.title_number.toLowerCase().includes(searchLower)) ||
					(r.owner_person_id && r.owner_person_id.toLowerCase().includes(searchLower)) ||
					(r.owner_org_id && r.owner_org_id.toLowerCase().includes(searchLower)),
			);
		}
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (title_type) {
			records = records.filter(r => r.title_type === title_type);
		}
		if (start_date) {
			records = records.filter(r => r.registration_date && r.registration_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.registration_date && r.registration_date <= end_date);
		}

		// Prepare export data
		const fields = [
			'title_id',
			'title_number',
			'title_type',
			'status',
			'registration_date',
			'market_value',
			'owner_person_id',
			'owner_org_id',
			'jurisdiction_id',
			'parcel_id',
			'property_id',
			'encumbrances',
			'notes',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="land_titles.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="land_titles.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting land titles:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-property/land-transactions - List & filter land transactions
server.get('/api/v1/land-property/land-transactions', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('land_transactions').value() || [];

		const {
			search,
			status,
			transaction_type,
			start_date,
			end_date,
			sort_by = 'transaction_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.reference && r.reference.toLowerCase().includes(searchLower)) ||
					(r.notes && r.notes.toLowerCase().includes(searchLower)),
			);
		}
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (transaction_type) {
			records = records.filter(r => r.transaction_type === transaction_type);
		}
		if (start_date) {
			records = records.filter(r => r.transaction_date && r.transaction_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.transaction_date && r.transaction_date <= end_date);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing land transactions:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-property/land-transactions/:id - Get a single land transaction by ID
server.get('/api/v1/land-property/land-transactions/:id', (req, res) => {
	try {
		const db = router.db;
		const transactionId = req.params.id;
		const record = db.get('land_transactions').find({ transaction_id: transactionId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Land transaction not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching land transaction:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-property/landtransactions/export - Export land transactions as CSV or XLSX
server.get('/api/v1/land-property/landtransactions/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('land_transactions').value() || [];

		const { format = 'csv', search, status, transaction_type, start_date, end_date } = req.query;

		// Filtering (reuse logic)
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.reference && r.reference.toLowerCase().includes(searchLower)) ||
					(r.notes && r.notes.toLowerCase().includes(searchLower)),
			);
		}
		if (status) {
			records = records.filter(r => r.status === status);
		}
		if (transaction_type) {
			records = records.filter(r => r.transaction_type === transaction_type);
		}
		if (start_date) {
			records = records.filter(r => r.transaction_date && r.transaction_date >= start_date);
		}
		if (end_date) {
			records = records.filter(r => r.transaction_date && r.transaction_date <= end_date);
		}

		// Prepare export data
		const fields = [
			'transaction_id',
			'reference',
			'transaction_type',
			'transaction_date',
			'status',
			'transaction_value',
			'title_id',
			'parcel_id',
			'property_id',
			'from_person_id',
			'from_org_id',
			'to_person_id',
			'to_org_id',
			'notes',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="land_transactions.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="land_transactions.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting land transactions:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-property/properties - List & filter properties
server.get('/api/v1/land-property/properties', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('properties').value() || [];

		const {
			search,
			jurisdiction_name,
			property_type,
			property_status,
			parcel_id,
			sort_by = 'created_at',
			sort_order = 'desc',
			page = 1,
			limit = 20,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.address && r.address.toLowerCase().includes(searchLower)) ||
					(r.owner_name && r.owner_name.toLowerCase().includes(searchLower)),
			);
		}
		if (jurisdiction_name) {
			records = records.filter(r => r.jurisdiction_name === jurisdiction_name);
		}
		if (property_type) {
			records = records.filter(r => r.property_type === property_type);
		}
		if (property_status) {
			records = records.filter(r => r.property_status === property_status);
		}
		if (parcel_id) {
			records = records.filter(r => r.parcel_id === parcel_id);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing properties:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-property/properties/:id - Get a single property by ID
server.get('/api/v1/land-property/properties/:id', (req, res) => {
	try {
		const db = router.db;
		const propertyId = req.params.id;
		const record = db.get('properties').find({ property_id: propertyId }).value();

		if (!record) {
			return res.status(404).json({ message: 'Property not found' });
		}

		return res.json({ data: record });
	} catch (error) {
		console.error('Error fetching property:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// POST /api/v1/land-property/properties/export - Export properties as CSV or XLSX
server.get('/api/v1/landproperty/properties/export', (req, res) => {
	try {
		const db = router.db;
		let records = db.get('properties').value() || [];
		const {
			format = 'csv',
			search,
			jurisdiction_name,
			property_type,
			property_status,
			parcel_id,
		} = req.body;
		console.log(records, jurisdiction_name);
		// Filtering (reuse logic)
		if (search) {
			const searchLower = search.toLowerCase();
			records = records.filter(
				r =>
					(r.address && r.address.toLowerCase().includes(searchLower)) ||
					(r.owner_name && r.owner_name.toLowerCase().includes(searchLower)),
			);
		}
		if (jurisdiction_name) {
			records = records.filter(r => r.jurisdiction_name === jurisdiction_name);
		}
		if (property_type) {
			records = records.filter(r => r.property_type === property_type);
		}
		if (property_status) {
			records = records.filter(r => r.property_status === property_status);
		}
		if (parcel_id) {
			records = records.filter(r => r.parcel_id === parcel_id);
		}

		// Prepare export data
		const fields = [
			'property_id',
			'address',
			'property_type',
			'property_status',
			'jurisdiction_name',
			'owner_count',
			'has_active_rental',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="properties.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="properties.xlsx"');
			return res.send(csv);
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting properties:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/land-property/properties/:propertyId/assessments - List & filter property tax assessments
server.get('/api/v1/land-property/properties/:propertyId/assessments', (req, res) => {
	try {
		const db = router.db;
		const propertyId = req.params.propertyId;
		let records =
			db.get('property_tax_assessments').filter({ property_id: propertyId }).value() || [];

		const {
			assessment_year,
			assessment_status_id,
			sort_by = 'assessment_year',
			sort_order = 'desc',
			page = 1,
			limit = 20,
		} = req.query;

		// Filtering
		if (assessment_year) {
			records = records.filter(r => String(r.assessment_year) === String(assessment_year));
		}
		if (assessment_status_id) {
			records = records.filter(r => r.assessment_status_id === assessment_status_id);
		}

		// Sorting
		records = records.sort((a, b) => {
			const aVal = a[sort_by] || '';
			const bVal = b[sort_by] || '';
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_items = records.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const pagedRecords = records.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedRecords,
			meta: {
				pagination: {
					total_items,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing property tax assessments:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// POST /api/v1/land-property/properties/:propertyId/assessments/export - Export property tax assessments as CSV or XLSX
server.get('/api/v1/land-property/properties/:propertyId/assessments/export', (req, res) => {
	try {
		const db = router.db;
		const propertyId = req.params.propertyId;
		let records =
			db.get('property_tax_assessments').filter({ property_id: propertyId }).value() || [];
		const { format = 'csv', assessment_year, assessment_status_id } = req.body;

		// Filtering
		if (assessment_year) {
			records = records.filter(r => String(r.assessment_year) === String(assessment_year));
		}
		if (assessment_status_id) {
			records = records.filter(r => r.assessment_status_id === assessment_status_id);
		}

		// Prepare export data
		const fields = [
			'assessment_id',
			'property_id',
			'assessment_year',
			'assessed_value',
			'tax_amount',
			'paid_amount',
			'balance_due',
			'due_date',
			'assessment_status',
			'is_overdue',
			'created_at',
			'updated_at',
		];
		const rows = records.map(r => fields.map(f => (r[f] !== undefined ? r[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', 'attachment; filename="assessments.csv"');
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', 'attachment; filename="assessments.xlsx"');
			return res.send(csv); // For demo, send CSV as XLSX
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting property tax assessments:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// transport-vehicles API
server.get('/api/v1/vehicles', (req, res) => {
	try {
		const db = router.db;
		let vehicles = db.get('transport_vehicles').value() || [];

		const {
			search,
			status,
			vehicle_class,
			fuel_type,
			body_type,
			registration_date_from,
			registration_date_to,
			sort_by = 'registration_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const searchLower = search.toLowerCase();
			vehicles = vehicles.filter(
				v =>
					(v.plate_number && v.plate_number.toLowerCase().includes(searchLower)) ||
					(v.owner_name && v.owner_name.toLowerCase().includes(searchLower)),
			);
		}

		if (status) {
			vehicles = vehicles.filter(v => v.status === status);
		}

		if (vehicle_class) {
			vehicles = vehicles.filter(v => v.vehicle_class === vehicle_class);
		}

		if (fuel_type) {
			vehicles = vehicles.filter(v => v.fuel_type === fuel_type);
		}

		if (body_type) {
			vehicles = vehicles.filter(v => v.body_type === body_type);
		}

		if (registration_date_from) {
			vehicles = vehicles.filter(
				v => new Date(v.registration_date) >= new Date(registration_date_from),
			);
		}

		if (registration_date_to) {
			vehicles = vehicles.filter(
				v => new Date(v.registration_date) <= new Date(registration_date_to),
			);
		}

		// Sort
		vehicles = vehicles.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];
			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = vehicles.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedVehicles = vehicles.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: pagedVehicles,
			meta: {
				pagination: {
					total_items: total_count,
					page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing transport vehicles:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
// GET /api/v1/transport-vehicles/:id
server.get('/api/v1/vehicles/:id', (req, res) => {
	const db = router.db;
	const { id } = req.params;

	const vehicle = db.get('transport_vehicles').find({ vehicle_id: id }).value();

	if (!vehicle) {
		return res.status(404).json({ message: 'Vehicle not found' });
	}

	// Construct full vehicle detail with fallback VIN if not available
	// const result = {
	// 	vehicle_id: vehicle.vehicle_id,
	// 	plate_number: vehicle.plate_number,
	// 	owner_name: vehicle.owner_name,
	// 	make_name: vehicle.make_name,
	// 	model_name: vehicle.model_name,
	// 	year_of_manufacture: vehicle.year_of_manufacture,
	// 	status: vehicle.status,
	// 	vehicle_class: vehicle.vehicle_class,
	// 	fuel_type: vehicle.fuel_type,
	// 	body_type: vehicle.body_type,
	// 	registration_date: vehicle.registration_date,
	// 	vin: vehicle.vin || `VIN-${Math.floor(Math.random() * 1000000)}`,
	// 	created_at: new Date().toISOString(),
	// 	updated_at: new Date().toISOString(),
	// };

	return res.json({ data: vehicle });
});

// GET /api/v1/transport-vehicles/export - Export transport vehicles as CSV or XLSX
server.get('/api/v1/vehicles/export', (req, res) => {
	try {
		const db = router.db;
		let vehicles = db.get('transport_vehicles').value() || [];

		const { format = 'csv', status, make_name, plate_number } = req.query;

		if (status) {
			vehicles = vehicles.filter(v => v.status === status);
		}
		if (make_name) {
			vehicles = vehicles.filter(v => v.make_name?.toLowerCase() === make_name.toLowerCase());
		}
		if (plate_number) {
			vehicles = vehicles.filter(v =>
				v.plate_number?.toLowerCase().includes(plate_number.toLowerCase()),
			);
		}

		const fields = [
			'vehicle_id',
			'plate_number',
			'owner_name',
			'make_name',
			'model_name',
			'year_of_manufacture',
			'status',
			'vehicle_class',
			'fuel_type',
			'body_type',
			'registration_date',
			'vin',
			'created_at',
		];

		const rows = vehicles.map(v => fields.map(f => v[f] ?? '').join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv' || format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				format === 'csv'
					? 'text/csv'
					: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', `attachment; filename="transport_vehicles.${format}"`);
			return res.send(csv);
		}

		return res.status(400).json({ message: 'Invalid export format' });
	} catch (error) {
		console.error('Error exporting transport vehicles:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/driving - List & filter driving licenses
server.get('/api/v1/admin/driving-licenses', (req, res) => {
	try {
		const db = router.db;
		let licenses = db.get('driving_licenses').value() || [];

		const {
			search,
			status,
			category_code,
			expiry_date_from,
			expiry_date_to,
			sort_by = 'issue_date',
			sort_order = 'desc',
			page = 1,
			page_size = 10,
		} = req.query;

		// Filtering
		if (search) {
			const lower = search.toLowerCase();
			licenses = licenses.filter(license => {
				const fullName = [
					license.person?.first_name,
					license.person?.middle_name,
					license.person?.last_name,
				]
					.filter(Boolean)
					.join(' ')
					.toLowerCase();
				return license.license_number?.toLowerCase().includes(lower) || fullName.includes(lower);
			});
		}

		if (status) {
			licenses = licenses.filter(l => l.status === status);
		}

		if (category_code) {
			licenses = licenses.filter(l =>
				l.allowed_categories?.some(cat => cat.category_code === category_code),
			);
		}

		if (expiry_date_from) {
			licenses = licenses.filter(l => new Date(l.expiry_date) >= new Date(expiry_date_from));
		}

		if (expiry_date_to) {
			licenses = licenses.filter(l => new Date(l.expiry_date) <= new Date(expiry_date_to));
		}

		// Sorting
		licenses = licenses.sort((a, b) => {
			const aVal =
				sort_by === 'person_name'
					? `${a.person?.first_name ?? ''} ${a.person?.last_name ?? ''}`.toLowerCase()
					: a[sort_by];
			const bVal =
				sort_by === 'person_name'
					? `${b.person?.first_name ?? ''} ${b.person?.last_name ?? ''}`.toLowerCase()
					: b[sort_by];

			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = licenses.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(page_size, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedLicenses = licenses.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		// Map to frontend DTO
		const result = pagedLicenses.map(license => ({
			driving_license_id: license.driving_license_id,
			license_number: license.license_number,
			issue_date: license.issue_date,
			expiry_date: license.expiry_date,
			allowed_categories: license.allowed_categories?.map(c => c.category_code) ?? [],
			status: license.status,
			person_name: [
				license.person?.first_name,
				license.person?.middle_name,
				license.person?.last_name,
			]
				.filter(Boolean)
				.join(' '),
		}));

		return res.json({
			data: result,
			meta: {
				pagination: {
					total_count,
					current_page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing driving licenses:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/driving-licenses/:id
server.get('/api/v1/admin/driving-licenses/:id', (req, res) => {
	const db = router.db;
	const { id } = req.params;

	const license = db.get('driving_licenses').find({ driving_license_id: id }).value();

	if (!license) {
		return res.status(404).json({ message: 'Driving license not found' });
	}

	// Ensure allowed_categories and tests are shaped correctly
	const allowed_categories =
		license.allowed_categories?.map(cat => ({
			category_code: cat.category_code,
			description: cat.description,
			granted_at: cat.granted_at,
		})) ?? [];

	const driving_tests =
		license.driving_tests?.map(test => ({
			driving_test_id: test.driving_test_id,
			test_type: test.test_type,
			vehicle_category_code: test.vehicle_category_code,
			category_description: test.category_description,
			test_date: test.test_date,
			test_location: test.test_location,
			result: test.result,
			score: test.score,
		})) ?? [];

	const result = {
		driving_license_id: license.driving_license_id,
		license_number: license.license_number,
		issue_date: license.issue_date,
		expiry_date: license.expiry_date,
		first_issue_date: license.first_issue_date,
		status: license.status,
		restrictions: license.restrictions,
		suspension_start_date: license.suspension_start_date,
		suspension_end_date: license.suspension_end_date,
		person: {
			...license.person,
		},
		request: {
			...license.request,
		},
		issued_document: {
			...license.issued_document,
		},
		allowed_categories,
		driving_tests,
		created_at: license.created_at,
		updated_at: license.updated_at,
	};

	return res.json({ data: result });
});
// GET /api/v1/driving-licenses/export - Export driving licenses as CSV or XLSX
server.get('/api/v1/admin/driving-licenses/export', (req, res) => {
	try {
		const db = router.db;
		let licenses = db.get('driving_licenses').value() || [];

		const { format = 'csv', status, category_code, expiry_date_from, expiry_date_to } = req.query;

		if (status) {
			licenses = licenses.filter(l => l.status === status);
		}
		if (category_code) {
			licenses = licenses.filter(l =>
				l.allowed_categories?.some(c => c.category_code === category_code),
			);
		}
		if (expiry_date_from) {
			licenses = licenses.filter(l => new Date(l.expiry_date) >= new Date(expiry_date_from));
		}
		if (expiry_date_to) {
			licenses = licenses.filter(l => new Date(l.expiry_date) <= new Date(expiry_date_to));
		}

		const fields = [
			'driving_license_id',
			'license_number',
			'issue_date',
			'expiry_date',
			'status',
			'person_name',
		];

		const rows = licenses.map(l => {
			const fullName = [l.person?.first_name, l.person?.middle_name, l.person?.last_name]
				.filter(Boolean)
				.join(' ');

			const flat = {
				...l,
				person_name: fullName,
			};

			return fields.map(f => flat[f] ?? '').join(',');
		});

		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv' || format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				format === 'csv'
					? 'text/csv'
					: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', `attachment; filename="driving_licenses.${format}"`);
			return res.send(csv);
		}

		return res.status(400).json({ message: 'Invalid export format' });
	} catch (error) {
		console.error('Error exporting driving licenses:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/traffic-fines - List & filter traffic fines
server.get('/api/v1/traffic-fines', (req, res) => {
	try {
		const db = router.db;
		let fines = db.get('traffic_fines').value() || [];

		const {
			search,
			status,
			offense_code,
			jurisdiction_name,
			due_date_from,
			due_date_to,
			sort_by = 'offense_date',
			sort_order = 'desc',
			page = 1,
			page_size = 10,
		} = req.query;

		// Filtering
		if (search) {
			const lower = search.toLowerCase();
			fines = fines.filter(fine => {
				return (
					fine.fine_reference_no?.toLowerCase().includes(lower) ||
					fine.person_name?.toLowerCase().includes(lower) ||
					fine.vehicle_plate_number?.toLowerCase().includes(lower)
				);
			});
		}

		if (status) {
			fines = fines.filter(f => f.status === status);
		}

		if (offense_code) {
			fines = fines.filter(f => f.offense_code === offense_code);
		}

		if (jurisdiction_name) {
			fines = fines.filter(
				f => f.jurisdiction_name?.toLowerCase() === jurisdiction_name.toLowerCase(),
			);
		}

		if (due_date_from) {
			fines = fines.filter(f => new Date(f.due_date) >= new Date(due_date_from));
		}

		if (due_date_to) {
			fines = fines.filter(f => new Date(f.due_date) <= new Date(due_date_to));
		}

		// Sorting
		fines = fines.sort((a, b) => {
			const aVal = a[sort_by];
			const bVal = b[sort_by];

			if (aVal === bVal) return 0;
			if (sort_order === 'asc') return aVal > bVal ? 1 : -1;
			return aVal < bVal ? 1 : -1;
		});

		// Pagination
		const total_count = fines.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(page_size, 10);
		const total_pages = Math.ceil(total_count / pageSize);
		const pagedFines = fines.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		// Map to TrafficFineListDTO
		const result = pagedFines.map(fine => ({
			traffic_fine_id: fine.traffic_fine_id,
			fine_reference_no: fine.fine_reference_no,
			offense_code: fine.offense_code,
			offense_description: fine.traffic_offense?.description ?? '',
			offense_date: fine.offense_date,
			offense_location: fine.offense_location,
			fine_amount: fine.fine_amount,
			currency_code: fine.currency_code,
			due_date: fine.due_date,
			status: fine.status,
			person_name: fine.person?.full_name ?? '',
			vehicle_plate_number: fine.vehicle?.plate_number ?? '',
			jurisdiction_name: fine.jurisdiction?.jurisdiction_name ?? '',
			is_paid: fine.status === 'Paid',
			payment_date: fine.payment?.payment_date ?? null,
			created_at: fine.created_at,
		}));

		return res.json({
			data: result,
			meta: {
				pagination: {
					total_count,
					current_page: pageNum,
					page_size: pageSize,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing traffic fines:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/traffic-fines/:id - Get a single traffic fine by ID
server.get('/api/v1/traffic-fines/:id', (req, res) => {
	try {
		const db = router.db;
		const { id } = req.params;

		const fine = db.get('traffic_fines').find({ traffic_fine_id: id }).value();

		if (!fine) {
			return res.status(404).json({ message: 'Traffic fine not found' });
		}

		const result = {
			traffic_fine_id: fine.traffic_fine_id,
			fine_reference_no: fine.fine_reference_no,
			offense_code: fine.offense_code,
			offense_date: fine.offense_date,
			offense_location: fine.offense_location,
			issuing_officer: fine.issuing_officer,
			fine_amount: fine.fine_amount,
			currency_code: fine.currency_code,
			due_date: fine.due_date,
			status: fine.status,
			person: {
				person_id: fine.person?.person_id,
				national_id_number: fine.person?.national_id_number,
				full_name: fine.person?.full_name,
			},
			vehicle: {
				vehicle_id: fine.vehicle?.vehicle_id,
				plate_number: fine.vehicle?.plate_number,
				make: fine.vehicle?.make,
				model: fine.vehicle?.model,
				color: fine.vehicle?.color,
			},
			driving_license: {
				driving_license_id: fine.driving_license?.driving_license_id,
				license_number: fine.driving_license?.license_number,
				status: fine.driving_license?.status,
				expiry_date: fine.driving_license?.expiry_date,
			},
			jurisdiction: {
				jurisdiction_id: fine.jurisdiction?.jurisdiction_id,
				jurisdiction_name: fine.jurisdiction?.jurisdiction_name,
				jurisdiction_type: fine.jurisdiction?.jurisdiction_type,
			},
			payment: fine.payment
				? {
						payment_id: fine.payment.payment_id,
						payment_reference: fine.payment.payment_reference,
						payment_date: fine.payment.payment_date,
						amount: fine.payment.amount,
						payment_method: fine.payment.payment_method,
						status: fine.payment.status,
				  }
				: undefined,
			traffic_offense: {
				offense_code: fine.traffic_offense?.offense_code,
				description: fine.traffic_offense?.description,
				default_fine_amount: fine.traffic_offense?.default_fine_amount,
				severity_level: fine.traffic_offense?.severity_level,
			},
			created_at: fine.created_at,
			updated_at: fine.updated_at,
		};

		return res.json({ data: result });
	} catch (error) {
		console.error('Error getting traffic fine:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// GET /api/v1/traffic-fines/export - Export traffic fines as CSV or XLSX
server.get('/api/v1/traffic-fines/export', (req, res) => {
	try {
		const db = router.db;
		let fines = db.get('traffic_fines').value() || [];

		const {
			format = 'csv',
			status,
			offense_code,
			jurisdiction_name,
			due_date_from,
			due_date_to,
		} = req.query;

		if (status) {
			fines = fines.filter(f => f.status === status);
		}
		if (offense_code) {
			fines = fines.filter(f => f.offense_code === offense_code);
		}
		if (jurisdiction_name) {
			fines = fines.filter(
				f => f.jurisdiction?.jurisdiction_name?.toLowerCase() === jurisdiction_name.toLowerCase(),
			);
		}
		if (due_date_from) {
			fines = fines.filter(f => new Date(f.due_date) >= new Date(due_date_from));
		}
		if (due_date_to) {
			fines = fines.filter(f => new Date(f.due_date) <= new Date(due_date_to));
		}

		const fields = [
			'traffic_fine_id',
			'fine_reference_no',
			'offense_code',
			'offense_date',
			'offense_location',
			'fine_amount',
			'currency_code',
			'due_date',
			'status',
			'person_name',
			'vehicle_plate_number',
			'jurisdiction_name',
			'is_paid',
			'payment_date',
			'created_at',
		];

		const rows = fines.map(f => fields.map(field => f[field] ?? '').join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		if (format === 'csv' || format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				format === 'csv'
					? 'text/csv'
					: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', `attachment; filename="traffic_fines.${format}"`);
			return res.send(csv);
		}

		return res.status(400).json({ message: 'Invalid export format' });
	} catch (error) {
		console.error('Error exporting traffic fines:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/land-property/assessments/:assessmentId', (req, res) => {
	try {
		const db = router.db;
		const assessmentId = req.params.assessmentId;

		// Find the assessment
		const assessment = db
			.get('property_tax_assessments')
			.find({ assessment_id: assessmentId })
			.value();

		if (!assessment) {
			return res.status(404).json({ message: 'Tax assessment not found' });
		}

		// Find the property info for this assessment
		const property = db.get('properties').find({ property_id: assessment.property_id }).value();

		// Find payments for this assessment (if you have a payments table, otherwise mock)
		const payments = db.get('property_payments')
			? db.get('property_payments').filter({ assessment_id: assessmentId }).value()
			: [
					// Example/mock payments
					{
						property_payment_id: 'pay-1',
						payment_id: 'pay-1',
						payment_date: '2025-03-01T10:00:00Z',
						payment_amount: assessment.paid_amount || 0,
						payment_method: 'Bank Transfer',
						transaction_reference: 'TXN123456',
					},
			  ];

		// Compose the response object as expected by your frontend
		const response = {
			data: {
				...assessment,
				property_address: property?.address || '',
				property_info: property
					? {
							address: property.address,
							property_type: property.property_type,
							jurisdiction_name: property.jurisdiction_name,
					  }
					: {},
				payments: payments || [],
				metadata: assessment.metadata || {},
				tax_rate: assessment.tax_rate || 0.02, // fallback if not present
			},
		};

		return res.json(response);
	} catch (error) {
		console.error('Error fetching assessment:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// --- Rental Agreements List & Filter ---
server.get('/api/v1/land-property/rental-agreements', (req, res) => {
	try {
		const db = router.db;
		let agreements = db.get('rental_agreements').value() || [];

		const {
			search,
			start_date,
			end_date,
			property_id,
			sort_by = 'start_date',
			sort_order = 'desc',
			rental_status_id, // <-- add this
			active_only, // <-- add this
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const s = search.toLowerCase();
			agreements = agreements.filter(
				a =>
					(a.property_address && a.property_address.toLowerCase().includes(s)) ||
					(a.landlord_name && a.landlord_name.toLowerCase().includes(s)) ||
					(a.tenant_name && a.tenant_name.toLowerCase().includes(s)),
			);
		}
		if (property_id) agreements = agreements.filter(a => a.property_id === property_id);
		if (start_date) agreements = agreements.filter(a => a.start_date >= start_date);
		if (end_date) agreements = agreements.filter(a => a.end_date <= end_date);
		// New: filter by rental_status_id
		if (rental_status_id) {
			agreements = agreements.filter(
				a => (a.rental_status_id || a.rental_status) === rental_status_id,
			);
		}

		// New: filter by active_only
		if (active_only === 'true' || active_only === true) {
			const today = new Date();
			agreements = agreements.filter(a => new Date(a.end_date || a.agreement_end_date) > today);
		}
		// Sorting
		agreements = agreements.sort((a, b) => {
			const dir = sort_order === 'asc' ? 1 : -1;
			if (sort_by === 'monthly_rent') return dir * ((a.monthly_rent || 0) - (b.monthly_rent || 0));
			return dir * (new Date(a[sort_by]) - new Date(b[sort_by]));
		});

		// Pagination
		const total_items = agreements.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const paged = agreements.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: paged,
			meta: {
				pagination: {
					page: pageNum,
					page_size: pageSize,
					total_items,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing rental agreements:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/land-property/rental-agreements/:id', (req, res) => {
	try {
		const db = router.db;
		const agreement = db
			.get('rental_agreements')
			.find({ rental_agreement_id: req.params.id })
			.value();
		if (!agreement) return res.status(404).json({ message: 'Rental agreement not found' });

		// Find the property info for this agreement
		const property = db.get('properties').find({ property_id: agreement.property_id }).value();

		const property_info = property
			? {
					address: property.address,
					property_type: property.property_type,
					jurisdiction_name: property.jurisdiction_name,
					parcel_info: property.parcel_info,
					property_status: property.property_status,
					created_at: property.created_at,
					updated_at: property.updated_at,
			  }
			: {
					address: '',
					property_type: '',
					jurisdiction_name: '',
					parcel_info: {},
					property_status: '',
					created_at: '',
					updated_at: '',
			  };

		// Landlord info (mocked or from db if you have a landlords table)
		const landlord_info = agreement.landlord_info || {
			name: agreement.landlord_name || 'John Doe',
			type: 'person',
			identification_no: 'ID123456',
			contact_phone: '+1234567890',
			contact_email: 'landlord@example.com',
		};

		// Tenant info (mocked or from db if you have a tenants table)
		const tenant_info = agreement.tenant_info || {
			name: agreement.tenant_name || 'Jane Smith',
			type: 'person',
			identification_no: 'ID654321',
			contact_phone: '+0987654321',
			contact_email: 'tenant@example.com',
		};

		// Compose the response object as expected by your frontend
		const response = {
			data: {
				...agreement,
				property_info,
				landlord_info,
				tenant_info,
				metadata: agreement.metadata || {},
			},
		};

		return res.json(response);
	} catch (error) {
		console.error('Error fetching rental agreement:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// --- Loan Agreements List & Filter ---
server.get('/api/v1/land-property/loan-agreements', (req, res) => {
	try {
		const db = router.db;
		let agreements = db.get('loan_agreements').value() || [];

		const {
			search,
			lender_org_id,
			borrower_id,
			loan_status_id,
			property_title_id,
			active_only,
			sort_by = 'start_date',
			sort_order = 'desc',
			page = 1,
			limit = 10,
		} = req.query;

		// Filtering
		if (search) {
			const s = search.toLowerCase();
			agreements = agreements.filter(
				a =>
					(a.lender_name && a.lender_name.toLowerCase().includes(s)) ||
					(a.borrower_name && a.borrower_name.toLowerCase().includes(s)),
			);
		}
		if (lender_org_id) agreements = agreements.filter(a => a.lender_org_id === lender_org_id);
		if (borrower_id) agreements = agreements.filter(a => a.borrower_id === borrower_id);
		if (loan_status_id) agreements = agreements.filter(a => a.loan_status_id === loan_status_id);
		if (property_title_id)
			agreements = agreements.filter(a => a.property_title_id === property_title_id);
		if (active_only === 'true') agreements = agreements.filter(a => a.loan_status === 'Active');

		// Sorting
		agreements = agreements.sort((a, b) => {
			const dir = sort_order === 'asc' ? 1 : -1;
			if (sort_by === 'loan_amount' || sort_by === 'outstanding_balance')
				return dir * ((a[sort_by] || 0) - (b[sort_by] || 0));
			return dir * (new Date(a[sort_by]) - new Date(b[sort_by]));
		});

		// Pagination
		const total_items = agreements.length;
		const pageNum = parseInt(page, 10);
		const pageSize = parseInt(limit, 10);
		const total_pages = Math.ceil(total_items / pageSize);
		const paged = agreements.slice((pageNum - 1) * pageSize, pageNum * pageSize);

		return res.json({
			data: paged,
			meta: {
				pagination: {
					page: pageNum,
					page_size: pageSize,
					total_items,
					total_pages,
					has_next: pageNum < total_pages,
					has_prev: pageNum > 1,
				},
			},
		});
	} catch (error) {
		console.error('Error listing loan agreements:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/land-property/loan-agreements/:id', (req, res) => {
	try {
		const db = router.db;
		const agreement = db.get('loan_agreements').find({ loan_agreement_id: req.params.id }).value();
		if (!agreement) {
			return res.status(404).json({ message: 'Loan agreement not found' });
		}

		// Lender info (mocked or from agreement)
		const lender_info = agreement.lender_info || {
			legal_name: agreement.lender_name || 'Bank A',
			registration_no: agreement.lender_registration_no || 'REG-123456',
			contact_phone: agreement.lender_phone || '+1234567890',
			contact_email: agreement.lender_email || 'lender@example.com',
		};

		// Borrower info (mocked or from agreement)
		const borrower_info = agreement.borrower_info || {
			name: agreement.borrower_name || 'John Doe',
			type: agreement.borrower_type || 'person',
			identification_no: agreement.borrower_identification_no || 'ID123456',
			contact_phone: agreement.borrower_phone || '+0987654321',
			contact_email: agreement.borrower_email || 'borrower@example.com',
		};

		// Property title info (collateral)
		const property_title_info =
			agreement.property_title_info ||
			(agreement.property_title_id
				? {
						title_number: agreement.property_title_number || 'TITLE-001',
						property_address: agreement.property_address || '123 Main St',
				  }
				: undefined);

		// Compose the response object as expected by your frontend
		const response = {
			data: {
				loan_agreement_id: agreement.loan_agreement_id,
				loan_amount: agreement.loan_amount,
				outstanding_balance: agreement.outstanding_balance,
				total_paid: agreement.total_paid,
				interest_rate: agreement.interest_rate,
				monthly_payment_amount: agreement.monthly_payment_amount,
				loan_status: agreement.loan_status,
				created_at: agreement.created_at,
				updated_at: agreement.updated_at,
				loan_start_date: agreement.loan_start_date,
				loan_end_date: agreement.loan_end_date,
				days_remaining: agreement.days_remaining,
				lender_info,
				borrower_info,
				property_title_id: agreement.property_title_id,
				property_title_info,
				agreement_document_url: agreement.agreement_document_url,
				metadata: agreement.metadata || {},
			},
		};

		return res.json(response);
	} catch (error) {
		console.error('Error fetching loan agreement:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// --- Rental Agreements Export ---
server.post('/api/v1/land-property/rental-agreements/export', (req, res) => {
	try {
		const db = router.db;
		let agreements = db.get('rental_agreements').value() || [];
		const {
			format = 'csv',
			search,
			start_date,
			end_date,
			property_id,
			rental_status_id,
		} = req.body;

		// Filtering (reuse logic)
		if (search) {
			const s = search.toLowerCase();
			agreements = agreements.filter(
				a =>
					(a.property_address && a.property_address.toLowerCase().includes(s)) ||
					(a.landlord_name && a.landlord_name.toLowerCase().includes(s)) ||
					(a.tenant_name && a.tenant_name.toLowerCase().includes(s)),
			);
		}
		if (property_id) agreements = agreements.filter(a => a.property_id === property_id);
		if (start_date) agreements = agreements.filter(a => a.start_date >= start_date);
		if (end_date) agreements = agreements.filter(a => a.end_date <= end_date);
		if (rental_status_id)
			agreements = agreements.filter(a => a.rental_status_id === rental_status_id);

		// Prepare export data
		const fields = [
			'rental_agreement_id',
			'property_address',
			'landlord_name',
			'tenant_name',
			'start_date',
			'end_date',
			'monthly_rent',
			'rental_status',
			'created_at',
			'updated_at',
		];
		const rows = agreements.map(a => fields.map(f => (a[f] !== undefined ? a[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		const filename = 'rental_agreements_' + new Date().toISOString().split('T')[0] + '.' + format;

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
			return res.send(csv); // For demo, send CSV as XLSX
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting rental agreements:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// --- Loan Agreements Export ---
server.post('/api/v1/land-property/loan-agreements/export', (req, res) => {
	try {
		const db = router.db;
		let agreements = db.get('loan_agreements').value() || [];
		const {
			format = 'csv',
			search,
			lender_org_id,
			borrower_id,
			loan_status_id,
			property_title_id,
		} = req.body;

		// Filtering (reuse logic)
		if (search) {
			const s = search.toLowerCase();
			agreements = agreements.filter(
				a =>
					(a.lender_name && a.lender_name.toLowerCase().includes(s)) ||
					(a.borrower_name && a.borrower_name.toLowerCase().includes(s)),
			);
		}
		if (lender_org_id) agreements = agreements.filter(a => a.lender_org_id === lender_org_id);
		if (borrower_id) agreements = agreements.filter(a => a.borrower_id === borrower_id);
		if (loan_status_id) agreements = agreements.filter(a => a.loan_status_id === loan_status_id);
		if (property_title_id)
			agreements = agreements.filter(a => a.property_title_id === property_title_id);

		// Prepare export data
		const fields = [
			'loan_agreement_id',
			'borrower_name',
			'lender_name',
			'loan_amount',
			'interest_rate',
			'start_date',
			'end_date',
			'outstanding_balance',
			'loan_status',
			'has_collateral',
			'created_at',
			'updated_at',
		];
		const rows = agreements.map(a => fields.map(f => (a[f] !== undefined ? a[f] : '')).join(','));
		const csv = [fields.join(','), ...rows].join('\r\n');

		const filename = 'loan_agreements_' + new Date().toISOString().split('T')[0] + '.' + format;

		if (format === 'csv') {
			res.setHeader('Content-Type', 'text/csv');
			res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
			return res.send(csv);
		} else if (format === 'xlsx') {
			res.setHeader(
				'Content-Type',
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
			return res.send(csv); // For demo, send CSV as XLSX
		} else {
			return res.status(400).json({ message: 'Invalid export format' });
		}
	} catch (error) {
		console.error('Error exporting loan agreements:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Lab Test Results API
server.get('/api/v1/admin/person/persons/:personId/lab-tests', (req, res) => {
	try {
		const db = router.db;
		const personId = req.params.personId;
		const queryParams = req.query;

		// Get pagination parameters or set defaults
		const page = parseInt(queryParams.page) || 1;
		const limit = parseInt(queryParams.limit) || 10;
		const offset = (page - 1) * limit;

		// Filter by person ID
		let labTests = db.get('lab_tests').filter({ person_id: personId }).value();

		// Apply filters if provided
		if (queryParams.result_status) {
			labTests = labTests.filter(test => test.result_status === queryParams.result_status);
		}

		if (queryParams.test_name) {
			labTests = labTests.filter(test =>
				test.test_name.toLowerCase().includes(queryParams.test_name.toLowerCase()),
			);
		}

		// Apply sorting
		const sortBy = queryParams.sort_by || 'test_date';
		const sortOrder = queryParams.sort_order || 'desc';

		labTests.sort((a, b) => {
			if (sortOrder === 'asc') {
				return a[sortBy] > b[sortBy] ? 1 : -1;
			} else {
				return a[sortBy] < b[sortBy] ? 1 : -1;
			}
		});

		// Paginate results
		const paginatedResults = labTests.slice(offset, offset + limit);

		// Prepare response
		const response = {
			data: paginatedResults,
			pagination: {
				current_page: page,
				page_size: limit,
				total_count: labTests.length,
				total_pages: Math.ceil(labTests.length / limit),
			},
		};

		return res.json(response);
	} catch (error) {
		console.error('Error fetching lab test results:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/person/persons/lab-tests/:testId', (req, res) => {
	try {
		const db = router.db;
		const testId = req.params.testId;

		const test = db.get('lab_tests').find({ lab_test_id: testId }).value();

		if (!test) {
			return res.status(404).json({ message: 'Lab test not found' });
		}

		return res.json({ data: test });
	} catch (error) {
		console.error('Error fetching lab test:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Insurance Memberships API
server.get('/api/v1/admin/person/persons/:personId/insurance-memberships', (req, res) => {
	try {
		const db = router.db;
		const personId = req.params.personId;
		const queryParams = req.query;

		const page = parseInt(queryParams.page) || 1;
		const limit = parseInt(queryParams.limit) || 10;
		const offset = (page - 1) * limit;

		let memberships = db.get('insurance_memberships').filter({ person_id: personId }).value();

		// Apply filters
		if (queryParams.status) {
			memberships = memberships.filter(m => m.status === queryParams.status);
		}

		if (queryParams.provider) {
			memberships = memberships.filter(m =>
				m.insurance_provider.toLowerCase().includes(queryParams.provider.toLowerCase()),
			);
		}

		// Apply sorting
		const sortBy = queryParams.sort_by || 'start_date';
		const sortOrder = queryParams.sort_order || 'desc';

		memberships.sort((a, b) => {
			if (sortOrder === 'asc') {
				return a[sortBy] > b[sortBy] ? 1 : -1;
			} else {
				return a[sortBy] < b[sortBy] ? 1 : -1;
			}
		});

		// Paginate results
		const paginatedResults = memberships.slice(offset, offset + limit);

		// Prepare response
		const response = {
			data: paginatedResults,
			pagination: {
				current_page: page,
				page_size: limit,
				total_count: memberships.length,
				total_pages: Math.ceil(memberships.length / limit),
			},
		};

		return res.json(response);
	} catch (error) {
		console.error('Error fetching insurance memberships:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

server.get('/api/v1/admin/person/insurance-memberships/:membershipId', (req, res) => {
	try {
		const db = router.db;
		const membershipId = req.params.membershipId;

		const membership = db
			.get('insurance_memberships')
			.find({ membership_id: membershipId })
			.value();

		if (!membership) {
			return res.status(404).json({ message: 'Insurance membership not found' });
		}

		return res.json({ data: membership });
	} catch (error) {
		console.error('Error fetching insurance membership:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

// Vaccination Records API
server.get('/api/v1/admin/person/persons/:personId/vaccinations', (req, res) => {
	try {
		const db = router.db;
		const personId = req.params.personId;
		const queryParams = req.query;

		const page = parseInt(queryParams.page) || 1;
		const limit = parseInt(queryParams.limit) || 10;
		const offset = (page - 1) * limit;

		let vaccinations = db.get('vaccinations_record').filter({ person_id: personId }).value();
		// Apply filters
		if (queryParams.vaccine_name) {
			vaccinations = vaccinations.filter(v =>
				v.vaccine_name.toLowerCase().includes(queryParams.vaccine_name.toLowerCase()),
			);
		}

		if (queryParams.jurisdiction_id) {
			vaccinations = vaccinations.filter(
				v => v.administering_jurisdiction_id === queryParams.jurisdiction_id,
			);
		}

		// Apply sorting
		const sortBy = queryParams.sort_by || 'vaccination_date';
		const sortOrder = queryParams.sort_order || 'desc';

		vaccinations.sort((a, b) => {
			if (sortOrder === 'asc') {
				return a[sortBy] > b[sortBy] ? 1 : -1;
			} else {
				return a[sortBy] < b[sortBy] ? 1 : -1;
			}
		});

		// Paginate results
		const paginatedResults = vaccinations.slice(offset, offset + limit);

		// Prepare response
		const response = {
			data: paginatedResults,
			pagination: {
				current_page: page,
				page_size: limit,
				total_count: vaccinations.length,
				total_pages: Math.ceil(vaccinations.length / limit),
			},
		};

		return res.json(response);
	} catch (error) {
		console.error('Error fetching vaccination records:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});

//   server.get('/api/v1/admin/person/persons/vaccinations/:vaccinationId', (req, res) => {
//     try {
//       const db = router.db;
//       const vaccinationId = req.params.vaccinationId;

//       const vaccination = db.get('vaccinations').find({ vaccination_record_id: vaccinationId }).value();

//       if (!vaccination) {
//         return res.status(404).json({ message: 'Vaccination record not found' });
//       }

//       return res.json({ data: vaccination });

//     } catch (error) {
//       console.error('Error fetching vaccination record:', error);
//       return res.status(500).json({ message: 'Server error' });
//     }
//   });

//   // Initialize mock data
//   server.post('/api/v1/health-welfare/init-mock-data', (req, res) => {
//     try {
//       const db = router.db;

//       // Lab Tests mock data
//       db.set('lab_tests', [
//         {
//           lab_test_id: "lt-1001",
//           request_id: "req-2023-001",
//           person_id: "6f7g8h9i-0j1k-2l3m-4n5o-6p7q8r9s0t1u",
//           person: {
//             person_id: "6f7g8h9i-0j1k-2l3m-4n5o-6p7q8r9s0t1u",
//             national_id_number: "AUS19830317",
//             first_name: "Jennifer",
//             middle_name: "Louise",
//             last_name: "Wilson",
//             date_of_birth: "1983-03-17",
//             gender: "Female"
//           },
//           ordering_facility: "Brisbane Medical Center",
//           performing_lab: "Queensland Pathology",
//           test_name: "Complete Blood Count",
//           test_date: "2023-06-15",
//           result_value: "WBC: 6.5, RBC: 4.7, HGB: 14.2",
//           result_status: "Normal",
//           notes: "All values within normal range",
//           created_at: "2023-06-15T14:30:00Z",
//           updated_at: "2023-06-15T14:30:00Z"
//         },
//         // ... more lab tests
//       ]).write();

//       // Insurance Memberships mock data
//       db.set('insurance_memberships', [
//         {
//           membership_id: "ins-1001",
//           request_id: "req-ins-2023-001",
//           person_id: "6f7g8h9i-0j1k-2l3m-4n5o-6p7q8r9s0t1u",
//           person: {
//             person_id: "6f7g8h9i-0j1k-2l3m-4n5o-6p7q8r9s0t1u",
//             national_id_number: "AUS19830317",
//             first_name: "Jennifer",
//             middle_name: "Louise",
//             last_name: "Wilson",
//             date_of_birth: "1983-03-17",
//             gender: "Female"
//           },
//           insurance_provider: "Medicare Australia",
//           policy_number: "MED12345678",
//           start_date: "2020-01-01",
//           end_date: "2025-12-31",
//           status: "Active",
//           created_at: "2020-01-01T00:00:00Z",
//           updated_at: "2023-01-15T09:30:00Z"
//         },
//         // ... more insurance memberships
//       ]).write();

//       // Vaccinations mock data
//       db.set('vaccinations', [
//         {
//           vaccination_record_id: "vac-1001",
//           request_id: "req-vac-2023-001",
//           issued_document_id: "doc-vac-2023-001",
//           person_id: "6f7g8h9i-0j1k-2l3m-4n5o-6p7q8r9s0t1u",
//           person: {
//             person_id: "6f7g8h9i-0j1k-2l3m-4n5o-6p7q8r9s0t1u",
//             national_id_number: "AUS19830317",
//             first_name: "Jennifer",
//             middle_name: "Louise",
//             last_name: "Wilson",
//             date_of_birth: "1983-03-17",
//             gender: "Female"
//           },
//           vaccine_name: "COVID-19 Pfizer",
//           vaccine_batch_no: "PF12345",
//           vaccination_date: "2021-08-15",
//           dose_number: 1,
//           total_doses: 2,
//           administering_facility: "Brisbane Vaccination Center",
//           administering_jurisdiction_id: "QLD-HEALTH",
//           next_due_date: "2021-09-05",
//           created_at: "2021-08-15T10:30:00Z",
//           updated_at: "2021-08-15T10:30:00Z"
//         },
//         // ... more vaccinations
//       ]).write();

//       return res.json({ message: "Mock data initialized successfully" });

//     } catch (error) {
//       console.error('Error initializing mock data:', error);
//       return res.status(500).json({ message: 'Server error' });
//     }
//   });

server.use(router);
server.listen(3000, () => {
	console.log('JSON Server is running');
});

server.get('/api/v1/admin/services', (req, res) => {
	try {
		const db = router.db;
		const servicesData = db.get('services').value();

		// Pagination and filtering (optional, but recommended)
		const { page = 1, pageSize = 20, search, category, jurisdiction_level, status } = req.query;
		let filtered = [...servicesData];

		// Filtering logic
		if (search) {
			filtered = filtered.filter(
				s =>
					s.name.toLowerCase().includes(search.toLowerCase()) ||
					s.code.toLowerCase().includes(search.toLowerCase()),
			);
		}
		if (category && category !== 'all') {
			filtered = filtered.filter(s => s.category === category);
		}
		if (jurisdiction_level && jurisdiction_level !== 'all') {
			filtered = filtered.filter(s => s.applicable_jurisdiction_level === jurisdiction_level);
		}
		if (status && status !== 'all') {
			filtered = filtered.filter(s => s.is_active === (status === 'active'));
		}

		// Pagination
		const pageNum = parseInt(page, 10);
		const pageSizeNum = parseInt(pageSize, 10);
		const total = filtered.length;
		const paginated = filtered.slice((pageNum - 1) * pageSizeNum, pageNum * pageSizeNum);

		return res.json({
			services: paginated,
			total,
			page: pageNum,
			pageSize: pageSizeNum,
		});
	} catch (error) {
		console.error('Error retrieving services data:', error);
		return res.status(500).json({ message: 'Server error' });
	}
});
