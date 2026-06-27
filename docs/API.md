# API Documentation

Comprehensive API reference for UC Core agricultural management system.

## Table of Contents

- [Getting Started](#getting-started)
- [App Configuration](#app-configuration)
- [Authentication](#authentication)
- [Health Check](#health-check)
- [Users API](#users-api)
- [Roles & Permissions API](#roles--permissions-api)
- [Farms API](#farms-api)
- [Plots API](#plots-api)
- [Crops & Varieties API](#crops--varieties-api)
- [Crop Plans API](#crop-plans-api)
- [Cultivations API](#cultivations-api)
- [Tasks API](#tasks-api)
- [Activities API](#activities-api)
- [File Upload API](#file-upload-api)
- [Sensor & IoT API](#sensor--iot-api)
- [Forecasts API](#forecasts-api)
- [Task Categories API](#task-categories-api)
- [Error Responses](#error-responses)
  - [Error Codes Reference](#error-codes-reference)
- [Pagination](#pagination)
- [Global Features](#global-features)

## Getting Started

### Base URL

```
Development: http://localhost:3000
Production: https://api.uc-core.com
```

### Interactive Documentation

Visit the Swagger UI for interactive API exploration:

```
http://localhost:3000/api/docs
```

### API Versioning

Currently using base path without versioning. Future versions may use `/v1`, `/v2` prefixes.

### Content Type

All requests and responses use JSON:

```
Content-Type: application/json
Accept: application/json
```

### Naming Convention

All request and response fields use **camelCase**:
- `accessToken`, `refreshToken` (not `access_token`, `refresh_token`)
- `firstName`, `lastName` (not `first_name`, `last_name`)
- `createdAt`, `updatedAt` (not `created_at`, `updated_at`)

### Response Structure

All API responses are wrapped in a standardized structure:

#### Success Response
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation successful",
  "data": { ... },
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/resource"
}
```

#### Paginated Response
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Data retrieved successfully",
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/resource"
}
```

#### Error Response
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Error description",
  "errorCode": "ERR_1001",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/resource",
  "method": "POST",
  "errors": [ ... ]
}
```

> **Note:** The response examples in the API documentation below show the content of the `data` field for brevity. Actual responses include the full wrapper structure.

## App Configuration

Before authenticating, clients must retrieve encryption configuration for secure password transmission.

### Get App Configuration

Retrieve encryption settings required for password encryption.

**Endpoint:** `GET /app-config`

**Authorization:** Public (no authentication required)

**Response:** `200 OK`
```json
{
  "encryption": {
    "key": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
    "algorithm": "aes-256-cbc",
    "ivLength": 16
  },
  "version": "1.0.0"
}
```

### Password Encryption

**All passwords must be encrypted before sending to the API.** This applies to:
- `POST /auth/login` - password field
- `POST /users` - password field (admin user creation)
- `POST /auth/reset-password` - oldPassword and newPassword fields

#### Encryption Flow

1. Call `GET /app-config` to retrieve encryption settings
2. Generate a random IV (Initialization Vector) of the specified length (16 bytes)
3. Encrypt the password using AES-256-CBC with the provided key and generated IV
4. Send the encrypted password in format: `{iv_hex}:{encrypted_hex}`

#### JavaScript Example

```javascript
const crypto = require('crypto');

async function encryptPassword(password) {
  // 1. Get encryption config
  const response = await fetch('/app-config');
  const { encryption } = await response.json();

  // 2. Generate random IV
  const iv = crypto.randomBytes(encryption.ivLength);

  // 3. Create cipher and encrypt
  const cipher = crypto.createCipheriv(
    encryption.algorithm,
    Buffer.from(encryption.key),
    iv
  );

  let encrypted = cipher.update(password, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  // 4. Return in expected format: iv:encryptedData
  return `${iv.toString('hex')}:${encrypted}`;
}

// Usage
const encryptedPassword = await encryptPassword('MySecureP@ss123');

// Send to login
await fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: encryptedPassword  // Encrypted, not plaintext!
  })
});
```

#### Browser/Frontend Example

```javascript
async function encryptPassword(password) {
  const response = await fetch('/app-config');
  const { encryption } = await response.json();

  // Generate random IV
  const iv = crypto.getRandomValues(new Uint8Array(encryption.ivLength));

  // Import the key
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(encryption.key),
    { name: 'AES-CBC' },
    false,
    ['encrypt']
  );

  // Encrypt
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-CBC', iv },
    key,
    new TextEncoder().encode(password)
  );

  // Convert to hex format
  const ivHex = Array.from(iv).map(b => b.toString(16).padStart(2, '0')).join('');
  const encHex = Array.from(new Uint8Array(encrypted)).map(b => b.toString(16).padStart(2, '0')).join('');

  return `${ivHex}:${encHex}`;
}
```

**Error Response (Invalid Encryption):** `400 Bad Request`
```json
{
  "statusCode": 400,
  "message": "Bad Request",
  "error": "Invalid encrypted password format. Expected format: iv:encryptedData"
}
```

## Authentication

UC Core uses JWT (JSON Web Token) authentication with refresh tokens.

> **Important:** All password fields must be encrypted using the encryption config from `/app-config`. See [Password Encryption](#password-encryption) above.

### Login

Authenticate with email and encrypted password to receive access and refresh tokens.

**Endpoint:** `POST /auth/login`

**Authorization:** Public (no authentication required)

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4:9f8e7d6c5b4a39281726354"
}
```

**Response:** `200 OK`
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900,
  "tokenType": "Bearer",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "username": "johndoe",
    "firstName": "John",
    "lastName": "Doe",
    "status": "active"
  }
}
```

**Note:** The password must be encrypted using the encryption config from `/app-config`. The format is `{iv_hex}:{encrypted_hex}`.

**Error Responses:**
- `401 Unauthorized` - Invalid credentials
- `400 Bad Request` - Missing fields, invalid format, or decryption failed

### Using Access Token

Include the access token in the `Authorization` header for all authenticated requests:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Refresh Token

Exchange a refresh token for a new access token when it expires.

**Endpoint:** `POST /auth/refresh`

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:** `200 OK`
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900,
  "tokenType": "Bearer",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "username": "johndoe",
    "firstName": "John",
    "lastName": "Doe",
    "status": "active"
  }
}
```

### Get Current User

Retrieve the currently authenticated user's information.

**Endpoint:** `POST /auth/me`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "username": "johndoe",
  "firstName": "John",
  "lastName": "Doe",
  "fullName": "John Doe",
  "status": "active",
  "contactNo": "+1234567890",
  "address": "123 Main St",
  "profileImageUrl": "https://example.com/avatar.jpg",
  "isEmailVerified": true,
  "lastLoginAt": "2024-01-15T10:30:00Z",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### Logout

Invalidate the current refresh token.

**Endpoint:** `POST /auth/logout`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:** `204 No Content`

No response body is returned.

### Logout All Devices

Invalidate all refresh tokens for the current user.

**Endpoint:** `POST /auth/logout-all`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:** `204 No Content`

No response body is returned.

### Reset Password

Change the password for the authenticated user.

**Endpoint:** `POST /auth/reset-password`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "oldPassword": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4:encrypted_old_password",
  "newPassword": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4:encrypted_new_password"
}
```

**Note:** Both passwords must be encrypted using the encryption config from `/app-config`.

**Response:** `200 OK`
```json
{
  "message": "Password reset successfully"
}
```

**Error Responses:**
- `401 Unauthorized` - Invalid old password
- `400 Bad Request` - New password same as old, or decryption failed

## Health Check

### API Info

Get basic API information and version.

**Endpoint:** `GET /`

**Authorization:** Public (no authentication required)

**Response:** `200 OK`
```json
{
  "message": "Welcome to UC Core API",
  "version": "1.0.0",
  "documentation": "/api/docs"
}
```

### Health Status

Check application health status.

**Endpoint:** `GET /health`

**Authorization:** Public (no authentication required)

**Response:** `200 OK`
```json
{
  "message": "Service is healthy",
  "status": "ok",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "uptime": 123456.789,
  "environment": "production"
}
```

## Users API

Manage user accounts, roles, and farm access.

> **Note:** User registration is disabled. Users must be created by administrators via `POST /users`.

### Create User

Create a new user account. Only administrators can create users.

**Endpoint:** `POST /users`

**Authorization:** Admin role required (`@Roles('admin')`)

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "username": "newuser",
  "password": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4:encrypted_password",
  "firstName": "John",
  "lastName": "Doe",
  "contactNo": "+1234567890",
  "address": "123 Main St",
  "profileImageUrl": "https://example.com/avatar.jpg",
  "status": "active",
  "roleIds": ["role-uuid-1", "role-uuid-2"]
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `username` | Required. 3+ characters. Letters, numbers, underscores only (`^[a-zA-Z0-9_]+$`) |
| `email` | Required. Valid email format |
| `password` | Required. 8+ characters. Must be encrypted (see [Password Encryption](#password-encryption)) |
| `firstName` | Required |
| `lastName` | Required |
| `contactNo` | Optional |
| `address` | Optional |
| `profileImageUrl` | Optional |
| `status` | Optional. Enum: `active`, `inactive`, `suspended` (default: `active`) |
| `roleIds` | Required. Array of UUID role IDs. At least one role must be assigned |

**Response:** `201 Created`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "email": "newuser@example.com",
  "username": "newuser",
  "firstName": "John",
  "lastName": "Doe",
  "isEmailVerified": false,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation failed or password decryption failed
- `409 Conflict` - Email or username already exists

### List Users

**Endpoint:** `GET /users`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example:**
```
GET /users?page=1&limit=20
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "user@example.com",
      "username": "johndoe",
      "firstName": "John",
      "lastName": "Doe",
      "isEmailVerified": true,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "meta": {
    "total": 50,
    "page": 1,
    "limit": 20,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### List Active Users

Get all active users without pagination. Useful for dropdowns and assignment lists.

**Endpoint:** `GET /users/active/list`

**Response:** `200 OK`
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "username": "johndoe",
    "firstName": "John",
    "lastName": "Doe",
    "fullName": "John Doe",
    "status": "active"
  }
]
```

### Get User by ID

**Endpoint:** `GET /users/:id`

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "username": "johndoe",
  "firstName": "John",
  "lastName": "Doe",
  "contactNo": "+1234567890",
  "isEmailVerified": true,
  "status": "active",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-16T14:20:00Z"
}
```

### Get User with Roles

**Endpoint:** `GET /users/:id/with-roles`

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "username": "johndoe",
  "roles": [
    {
      "id": "role-id-1",
      "name": "farmer",
      "description": "Farm owner or manager"
    }
  ]
}
```

### Get User with Roles and Permissions

**Endpoint:** `GET /users/:id/with-roles-permissions`

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "roles": [
    {
      "id": "role-id-1",
      "name": "farmer",
      "permissions": [
        {
          "id": "perm-id-1",
          "resource": "farms",
          "action": "create"
        },
        {
          "id": "perm-id-2",
          "resource": "tasks",
          "action": "create"
        }
      ]
    }
  ]
}
```

### Update User

**Endpoint:** `PATCH /users/:id`

**Authorization:** Admin or Moderator role

**Request Body:**
```json
{
  "firstName": "Jane",
  "lastName": "Smith",
  "phoneNumber": "+9876543210"
}
```

**Response:** `200 OK`

### Delete User (Soft Delete)

**Endpoint:** `DELETE /users/:id`

**Authorization:** Requires `users:delete` permission (`@RequirePermission('users:delete')`)

**Response:** `204 No Content`

No response body is returned. The user is soft-deleted (marked with `deletedAt` timestamp).

### Verify User Email

**Endpoint:** `POST /users/:id/verify-email`

**Authorization:** Admin role

**Response:** `200 OK`

### Assign Roles to User

**Endpoint:** `POST /users/:id/roles`

**Authorization:** Admin role

**Request Body:**
```json
{
  "roleIds": [
    "role-id-1",
    "role-id-2"
  ]
}
```

**Response:** `200 OK`

### Grant Farm Access

**Endpoint:** `POST /users/:id/farm-access`

**Authorization:** Admin role

**Request Body:**
```json
{
  "farmId": "farm-id-123",
  "accessLevel": "FULL"
}
```

**Response:** `201 Created`

### Get User's Farm Access

**Endpoint:** `GET /users/:id/farm-access`

**Response:** `200 OK`
```json
[
  {
    "id": "access-id-1",
    "farmId": "farm-id-123",
    "accessLevel": "FULL",
    "createdAt": "2024-01-15T10:30:00Z"
  }
]
```

### Revoke Farm Access

**Endpoint:** `DELETE /users/:id/farm-access`

**Authorization:** Admin role required (`@Roles('admin')`)

**Request Body:**
```json
{
  "farmIds": ["farm-id-123", "farm-id-456"]
}
```

**Response:** `200 OK`

## Roles & Permissions API

Manage roles and permissions for RBAC (Role-Based Access Control).

### Create Role

**Endpoint:** `POST /roles`

**Authorization:** Admin role

**Request Body:**
```json
{
  "name": "field_manager",
  "description": "Manages field operations and tasks",
  "isActive": true
}
```

**Response:** `201 Created`

### List Roles

**Endpoint:** `GET /roles`

**Query Parameters:**
- `page`, `limit`: Pagination

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "role-id-1",
      "name": "farmer",
      "description": "Farm owner or manager",
      "isActive": true
    }
  ],
  "meta": { "total": 10, "page": 1, "limit": 20, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false }
}
```

### Get Role by ID

**Endpoint:** `GET /roles/:id`

### Get Role with Permissions

**Endpoint:** `GET /roles/:id/with-permissions`

**Response:** `200 OK`
```json
{
  "id": "role-id-1",
  "name": "farmer",
  "description": "Farm owner or manager",
  "permissions": [
    {
      "id": "perm-id-1",
      "resource": "farms",
      "action": "create"
    },
    {
      "id": "perm-id-2",
      "resource": "farms",
      "action": "update"
    }
  ]
}
```

### Update Role

**Endpoint:** `PATCH /roles/:id`

**Authorization:** Admin role

### Delete Role

**Endpoint:** `DELETE /roles/:id`

**Authorization:** Admin role

### Assign Permissions to Role

**Endpoint:** `POST /roles/:id/permissions`

**Authorization:** Admin role

**Request Body:**
```json
{
  "permissionIds": [
    "perm-id-1",
    "perm-id-2"
  ]
}
```

### Create Permission

**Endpoint:** `POST /permissions`

**Request Body:**
```json
{
  "resource": "tasks",
  "action": "delete",
  "description": "Delete tasks"
}
```

### List Permissions

**Endpoint:** `GET /permissions`

**Query Parameters:**
- `resource` (optional): Filter by resource (e.g., "farms", "tasks")

### Get Permission by ID

**Endpoint:** `GET /permissions/:id`

### Get Permission with Roles

**Endpoint:** `GET /permissions/:id/with-roles`

## Farms API

Manage agricultural farms with geospatial boundaries.

### Create Farm

**Endpoint:** `POST /farms`

**Request Body:**
```json
{
  "farmName": "Green Valley Farm",
  "odooId": "FARM-001",
  "locationAddress": "123 Farm Road, County",
  "ownerId": "user-uuid",
  "area": 50.5,
  "areaUnit": "hectare",
  "boundary": {
    "type": "Polygon",
    "coordinates": [
      [
        [longitude1, latitude1],
        [longitude2, latitude2],
        [longitude3, latitude3],
        [longitude1, latitude1]
      ]
    ]
  },
  "metadata": {}
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `farmName` | Required. String |
| `odooId` | Optional. External system reference |
| `locationAddress` | Optional. String |
| `ownerId` | Optional. UUID of the farm owner |
| `area` | Optional. Number |
| `areaUnit` | Optional. Enum: `acre`, `hectare`, `sqm`, `sqft` (default: `acre`) |
| `boundary` | Optional. GeoJSON Polygon |
| `metadata` | Optional. JSON object for additional data |

**Response:** `201 Created`
```json
{
  "id": "farm-id-123",
  "farmName": "Green Valley Farm",
  "farmCode": "GVF-001",
  "area": 50.5,
  "areaUnit": "hectare",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

### List Farms

**Endpoint:** `GET /farms`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "farm-id-123",
      "farmName": "Green Valley Farm",
      "farmCode": "GVF-001",
      "area": 50.5,
      "areaUnit": "hectare",
      "location": {
        "type": "Point",
        "coordinates": [-122.4194, 37.7749]
      }
    }
  ],
  "meta": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Get Farm by ID

**Endpoint:** `GET /farms/:id`

**Response:** `200 OK` (includes full boundary data)

### Update Farm

**Endpoint:** `PATCH /farms/:id`

**Request Body:**
```json
{
  "farmName": "Green Valley Organic Farm",
  "description": "Updated description"
}
```

### Delete Farm (Soft Delete)

**Endpoint:** `DELETE /farms/:id`

**Response:** `200 OK`

## Plots API

Manage agricultural plots within farms.

### Create Plot

**Endpoint:** `POST /plots`

**Request Body:**
```json
{
  "farmId": "farm-uuid",
  "plotCode": "PLOT-A1",
  "plotName": "Plot A1",
  "area": 2.5,
  "cultivatedArea": 2.0,
  "areaUnit": "hectare",
  "boundary": {
    "type": "Polygon",
    "coordinates": [[...]]
  },
  "metadata": {}
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `farmId` | Required. UUID of the parent farm |
| `plotCode` | Required. Unique plot code (max 50 chars) |
| `plotName` | Optional. Human-readable name (max 255 chars) |
| `area` | Optional. Total plot area (decimal) |
| `cultivatedArea` | Optional. Cultivated portion of the plot (decimal) |
| `areaUnit` | Optional. Enum: `acre`, `hectare`, `sqm`, `sqft` (default: `acre`) |
| `boundary` | Optional. GeoJSON Polygon |
| `metadata` | Optional. JSON object for additional data |

**Response:** `201 Created`
```json
{
  "id": "plot-uuid",
  "farmId": "farm-uuid",
  "plotCode": "PLOT-A1",
  "plotName": "Plot A1",
  "area": 2.5,
  "cultivatedArea": 2.0,
  "areaUnit": "hectare",
  "createdAt": "2024-03-15T10:00:00Z"
}
```

### List Plots

**Endpoint:** `GET /plots`

**Query Parameters:**
- `farmId` (optional): Filter by farm UUID
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "plot-uuid",
      "farmId": "farm-uuid",
      "plotCode": "PLOT-A1",
      "plotName": "Plot A1",
      "area": 2.5,
      "cultivatedArea": 2.0,
      "areaUnit": "hectare",
      "farm": {
        "id": "farm-uuid",
        "farmName": "Green Valley Farm"
      }
    }
  ],
  "meta": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Get Plot by ID

**Endpoint:** `GET /plots/:id`

### Update Plot

**Endpoint:** `PATCH /plots/:id`

**Request Body:**
```json
{
  "plotName": "Updated Plot Name",
  "area": 3.0,
  "cultivatedArea": 2.5
}
```

### Delete Plot

**Endpoint:** `DELETE /plots/:id`

## Crops & Varieties API

Manage crop master data and varieties.

### Create Crop

**Endpoint:** `POST /crops`

**Request Body:**
```json
{
  "cropName": "Tomato"
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `cropName` | Required. String. Unique crop name |

**Response:** `201 Created`
```json
{
  "id": "crop-uuid",
  "cropName": "Tomato",
  "createdAt": "2024-03-15T10:00:00Z",
  "updatedAt": "2024-03-15T10:00:00Z"
}
```

### List Crops

**Endpoint:** `GET /crops`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "crop-uuid",
      "cropName": "Tomato",
      "createdAt": "2024-03-15T10:00:00Z"
    }
  ],
  "meta": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Get Crop by ID

**Endpoint:** `GET /crops/:id`

### Update Crop

**Endpoint:** `PATCH /crops/:id`

**Request Body:**
```json
{
  "cropName": "Updated Crop Name"
}
```

### Delete Crop

**Endpoint:** `DELETE /crops/:id`

### Import Crops from CSV

Bulk import crops and their varieties from a CSV file.

**Endpoint:** `POST /crops/import`

**Content-Type:** `multipart/form-data`

**Form Data:**
- `file`: CSV file to import

**Accepted MIME Types:**
- `text/csv`
- `application/vnd.ms-excel`
- `text/plain`
- Files with `.csv` extension

**CSV Format:**
```csv
crop_name,scientific_name,category,variety_name,growth_duration_days
Tomato,Solanum lycopersicum,VEGETABLE,Cherry Tomato,65
Tomato,Solanum lycopersicum,VEGETABLE,Roma,75
Wheat,Triticum aestivum,GRAIN,Winter Wheat,180
```

**Response:** `200 OK`
```json
{
  "message": "Crops and varieties imported successfully",
  "cropsCreated": 2,
  "varietiesCreated": 3
}
```

**Error Responses:**
- `400 Bad Request` - No file uploaded or invalid file type

### Create Variety

**Endpoint:** `POST /varieties`

**Request Body:**
```json
{
  "cropId": "crop-uuid",
  "varietyName": "Cherry Tomato",
  "varietyCode": "TOMATO-CHERRY",
  "harvestType": "multi_harvest",
  "description": "Small, sweet tomato variety",
  "cycles": {
    "totalCycle": 120,
    "cropCycle": 90,
    "maturityCycleDays": 60,
    "growthCycleDays": 30,
    "harvestCycleDays": 30,
    "numberOfCropCycle": 3
  }
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `cropId` | Required. UUID of the parent crop |
| `varietyName` | Required. String |
| `varietyCode` | Optional. String (max 50 chars) |
| `harvestType` | Required. Enum: `single_harvest`, `multi_harvest` |
| `description` | Optional. String |
| `cycles` | Optional. Object with cycle information |
| `cycles.totalCycle` | Optional. Number |
| `cycles.cropCycle` | Optional. Number |
| `cycles.maturityCycleDays` | Optional. Number |
| `cycles.growthCycleDays` | Optional. Number |
| `cycles.harvestCycleDays` | Optional. Number |
| `cycles.numberOfCropCycle` | Optional. Number |

**Response:** `201 Created`
```json
{
  "id": "variety-uuid",
  "cropId": "crop-uuid",
  "varietyName": "Cherry Tomato",
  "varietyCode": "TOMATO-CHERRY",
  "harvestType": "multi_harvest",
  "description": "Small, sweet tomato variety",
  "cycles": {
    "totalCycle": 120,
    "cropCycle": 90,
    "maturityCycleDays": 60,
    "growthCycleDays": 30,
    "harvestCycleDays": 30,
    "numberOfCropCycle": 3
  },
  "createdAt": "2024-03-15T10:00:00Z",
  "updatedAt": "2024-03-15T10:00:00Z"
}
```

### List Varieties

**Endpoint:** `GET /varieties`

**Query Parameters:**
- `cropId` (optional): Filter by crop UUID
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "variety-uuid",
      "varietyName": "Cherry Tomato",
      "varietyCode": "TOMATO-CHERRY",
      "harvestType": "multi_harvest",
      "crop": {
        "id": "crop-uuid",
        "cropName": "Tomato"
      }
    }
  ],
  "meta": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Get Variety by ID

**Endpoint:** `GET /varieties/:id`

### Update Variety

**Endpoint:** `PATCH /varieties/:id`

**Request Body:**
```json
{
  "varietyName": "Updated Variety Name",
  "harvestType": "single_harvest",
  "cycles": {
    "totalCycle": 150
  }
}
```

### Delete Variety

**Endpoint:** `DELETE /varieties/:id`

### Harvest Types

- `single_harvest` - Single harvest crop (harvested once)
- `multi_harvest` - Multiple harvest crop (harvested multiple times)

## Crop Plans API

Plan crop cultivation cycles. Crop plans are associated with farms and contain multiple cultivations.

### Create Crop Plan

**Endpoint:** `POST /crop-plans`

**Request Body:**
```json
{
  "planName": "Spring 2024 Tomato Plan",
  "farmId": "farm-uuid",
  "planType": "actual",
  "notes": "Spring planting season for tomatoes"
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `planName` | Required. String (max 255 chars) |
| `farmId` | Required. UUID of the farm |
| `planType` | Optional. Enum: `simulation`, `trial`, `actual` (default: `actual`) |
| `notes` | Optional. String |

**Response:** `201 Created`
```json
{
  "id": "crop-plan-uuid",
  "planName": "Spring 2024 Tomato Plan",
  "farmId": "farm-uuid",
  "planType": "actual",
  "status": "planned",
  "notes": "Spring planting season for tomatoes",
  "createdAt": "2024-03-15T10:00:00Z",
  "updatedAt": "2024-03-15T10:00:00Z"
}
```

### List Crop Plans

**Endpoint:** `GET /crop-plans`

**Query Parameters:**
- `farmId` (optional): Filter by farm UUID
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "crop-plan-uuid",
      "planName": "Spring 2024 Tomato Plan",
      "planType": "actual",
      "status": "in_progress",
      "farm": {
        "id": "farm-uuid",
        "farmName": "Green Valley Farm"
      },
      "createdAt": "2024-03-15T10:00:00Z"
    }
  ],
  "meta": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Get Crop Plan by ID

**Endpoint:** `GET /crop-plans/:id`

### Update Crop Plan

**Endpoint:** `PATCH /crop-plans/:id`

**Request Body:**
```json
{
  "planName": "Updated Plan Name",
  "status": "in_progress",
  "notes": "Updated notes",
  "startedAt": "2024-03-15T00:00:00Z",
  "endedAt": "2024-06-15T00:00:00Z"
}
```

**Updatable Fields:**
- `planName`
- `status` (Enum: `planned`, `in_progress`, `completed`, `cancelled`)
- `notes`
- `startedAt`
- `endedAt`

> **Note:** The `farmId` cannot be changed after creation.

### Delete Crop Plan

**Endpoint:** `DELETE /crop-plans/:id`

### Crop Plan Types

- `simulation` - Simulated plan for forecasting
- `trial` - Experimental trial plan
- `actual` - Actual production plan

### Crop Plan Statuses

- `planned` - Plan created but not started
- `in_progress` - Plan is currently active
- `completed` - Plan has been completed
- `cancelled` - Plan was cancelled

## Tasks API

Manage agricultural tasks with assignments and tracking.

### Create Task

**Endpoint:** `POST /tasks`

**Request Body:**
```json
{
  "taskTitle": "Irrigate tomato plots",
  "taskDescription": "Water all tomato plants in Plot A1",
  "farmId": "farm-id-123",
  "plotId": "plot-id-1",
  "categoryId": "category-id-1",
  "cultivationId": "cultivation-id-1",
  "cropId": "crop-id-1",
  "status": "todo",
  "priority": "high",
  "mode": "published",
  "dueDate": "2024-03-15T18:00:00Z",
  "assigneeId": "user-id-456",
  "metadata": {}
}
```

**Response:** `201 Created`
```json
{
  "id": "task-id-1",
  "taskTitle": "Irrigate tomato plots",
  "status": "todo",
  "priority": "high",
  "mode": "published",
  "dueDate": "2024-03-15T18:00:00Z",
  "createdAt": "2024-03-10T10:00:00Z"
}
```

### List Tasks

**Endpoint:** `GET /tasks`

**Query Parameters:**
- `status`: Filter by status (`todo`, `in_progress`, `completed`, etc.) - comma-separated for multiple
- `assigneeId`: Filter by assignee - comma-separated UUIDs for multiple
- `farmId`: Filter by farm - comma-separated UUIDs for multiple
- `plotId`: Filter by plot - comma-separated UUIDs for multiple
- `categoryId`: Filter by category - comma-separated UUIDs for multiple
- `cultivationId`: Filter by cultivation - comma-separated UUIDs for multiple
- `createdFrom`: Filter tasks created on or after this ISO 8601 date
- `createdTo`: Filter tasks created on or before this ISO 8601 date
- `assignedFrom`: Filter tasks assigned on or after this ISO 8601 date
- `assignedTo`: Filter tasks assigned on or before this ISO 8601 date
- `scheduledFrom`: Filter tasks scheduled on or after this ISO 8601 date
- `scheduledTo`: Filter tasks scheduled on or before this ISO 8601 date
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

**Example:**
```
GET /tasks?status=todo,in_progress&farmId=uuid-1,uuid-2&createdFrom=2024-01-01&page=1&limit=10
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "task-id-1",
      "taskTitle": "Irrigate tomato plots",
      "status": "todo",
      "priority": "high",
      "mode": "published",
      "dueDate": "2024-03-15T18:00:00Z",
      "assignedTo": {
        "id": "user-id-456",
        "username": "johndoe"
      },
      "farm": {
        "id": "farm-id-123",
        "farmName": "Green Valley Farm"
      }
    }
  ],
  "meta": { "total": 25, "page": 1, "limit": 10, "totalPages": 3, "hasNextPage": true, "hasPreviousPage": false }
}
```

### Get My Tasks

**Endpoint:** `GET /tasks/my-tasks`

Returns tasks assigned to the authenticated user.

**Query Parameters:**
- `status`: Filter by status - comma-separated for multiple
- `farmId`: Filter by farm - comma-separated UUIDs for multiple
- `plotId`: Filter by plot - comma-separated UUIDs for multiple
- `categoryId`: Filter by category - comma-separated UUIDs for multiple
- `cultivationId`: Filter by cultivation - comma-separated UUIDs for multiple
- `createdFrom`: Filter tasks created on or after this ISO 8601 date
- `createdTo`: Filter tasks created on or before this ISO 8601 date
- `assignedFrom`: Filter tasks assigned on or after this ISO 8601 date
- `assignedTo`: Filter tasks assigned on or before this ISO 8601 date
- `scheduledFrom`: Filter tasks scheduled on or after this ISO 8601 date
- `scheduledTo`: Filter tasks scheduled on or before this ISO 8601 date
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

### Get Task by ID

**Endpoint:** `GET /tasks/:id`

**Response:** `200 OK`
```json
{
  "id": "task-id-1",
  "taskTitle": "Irrigate tomato plots",
  "taskDescription": "Water all tomato plants in Plot A1",
  "status": "todo",
  "priority": "high",
  "mode": "published",
  "dueDate": "2024-03-15T18:00:00Z",
  "completedAt": null,
  "metadata": {},
  "assignedTo": {
    "id": "user-id-456",
    "username": "johndoe",
    "email": "john@example.com"
  },
  "farm": {
    "id": "farm-id-123",
    "farmName": "Green Valley Farm"
  },
  "plot": {
    "id": "plot-id-1",
    "plotCode": "PLOT-A1",
    "plotName": "Plot A1"
  },
  "category": {
    "id": "category-id-1",
    "categoryName": "Irrigation"
  },
  "cultivation": {
    "id": "cultivation-id-1",
    "stage": "vegetative"
  },
  "createdBy": {
    "id": "user-id-123",
    "username": "manager"
  },
  "createdAt": "2024-03-10T10:00:00Z",
  "updatedAt": "2024-03-10T10:00:00Z"
}
```

### Update Task

**Endpoint:** `PATCH /tasks/:id`

**Request Body:**
```json
{
  "status": "in_progress",
  "taskDescription": "Started irrigation at 2PM"
}
```

**Updatable Fields:**

Only the following fields can be updated via PATCH:
- `taskTitle`
- `taskDescription`
- `mode`
- `status`
- `priority`
- `assigneeId`
- `dueDate`
- `scheduledDate`
- `cultivationId`
- `assignedAt`
- `remarks`
- `metadata`
- `attachments`

> **Note:** The following fields are set at creation and cannot be updated: `categoryId`, `farmId`, `plotId`, `cropPlanId`, `cropId`

### Get Task Activities

**Endpoint:** `GET /tasks/:id/activities`

Retrieves all activities associated with a specific task.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "activity-id-1",
      "activityType": "Irrigation",
      "description": "Watered tomato plants",
      "startedAt": "2024-03-15T14:00:00Z",
      "endedAt": "2024-03-15T16:00:00Z"
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 10, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false }
}
```

### Delete Task

**Endpoint:** `DELETE /tasks/:id`

### Upload Tasks from CSV

Upload a CSV file to create multiple tasks in bulk. The file is processed asynchronously.

**Endpoint:** `POST /tasks/upload-csv`

**Content-Type:** `multipart/form-data`

**Form Data:**
- `file`: CSV file (required, max 10MB)

**Required CSV Columns:**
- `taskTitle` - Title of the task
- `farmId` - UUID of the farm
- `categoryId` - UUID of the task category

**Optional CSV Columns:**
- `taskDescription` - Description of the task
- `plotId` - UUID of the plot
- `cultivationId` - UUID of the cultivation
- `cropId` - UUID of the crop
- `assigneeId` - UUID of the user to assign the task to
- `status` - Task status (`todo`, `in_progress`, etc.)
- `priority` - Task priority (`low`, `medium`, `high`, `urgent`)
- `mode` - Task mode (`draft`, `published`)
- `dueDate` - Due date in ISO 8601 format
- `remarks` - Additional remarks

**Response:** `200 OK`
```json
{
  "uploadId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "CSV upload is being processed",
  "totalRecords": 150,
  "validationErrors": [
    {
      "row": 5,
      "field": "farmId",
      "message": "Invalid UUID format"
    }
  ],
  "s3Key": "task-uploads/user123/2024-03-15T10-30-00-tasks.csv"
}
```

**Error Responses:**
- `400 Bad Request` - No file uploaded, invalid file type, or missing required columns

### Get Upload Status

Check the processing status of a CSV upload.

**Endpoint:** `GET /tasks/upload-status/:uploadId`

**Response:** `200 OK`
```json
{
  "uploadId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "processing",
  "totalRecords": 150,
  "processedRecords": 75,
  "successCount": 70,
  "errorCount": 5,
  "errors": [
    {
      "row": 10,
      "field": "assigneeId",
      "message": "User not found"
    }
  ],
  "fileName": "tasks-march-2024.csv",
  "createdAt": "2024-03-15T10:30:00Z"
}
```

**Status Values:**
- `pending` - Upload queued for processing
- `processing` - Currently processing records
- `completed` - All records processed
- `failed` - Processing failed

**Error Responses:**
- `400 Bad Request` - Upload not found or expired (uploads expire after 1 hour)

### Task Modes

- `draft` - Task is in draft mode
- `published` - Task is published and active

### Task Statuses

- `todo` - Not started
- `in_progress` - Currently being worked on
- `on_hold` - Temporarily paused
- `in_review` - Awaiting review
- `completed` - Finished
- `cancelled` - Cancelled

### Task Priorities

- `low`
- `medium`
- `high`
- `urgent`

## Activities API

Track activities related to tasks, farms, plots, crop plans, and cultivations.

### Create Activity

**Endpoint:** `POST /activities`

**Request Body:**
```json
{
  "activityType": "Irrigation",
  "taskId": "task-uuid",
  "farmId": "farm-uuid",
  "plotId": "plot-uuid",
  "cropPlanId": "crop-plan-uuid",
  "cultivationId": "cultivation-uuid",
  "executorId": "user-uuid",
  "description": "Completed irrigation for tomato plants",
  "attachments": {
    "photos": ["url1", "url2"]
  },
  "geoLocation": {
    "type": "Point",
    "coordinates": [-122.4194, 37.7749]
  },
  "labourCount": 3,
  "labourHours": 6.5,
  "inputUsage": {
    "fertilizer": { "type": "NPK", "quantity": 50, "unit": "kg" },
    "pesticide": { "type": "Organic", "quantity": 5, "unit": "liters" }
  },
  "machineryUsage": {
    "tractor": { "hours": 2, "fuelUsed": 10 },
    "irrigationPump": { "hours": 4 }
  },
  "startedAt": "2024-03-15T08:00:00Z",
  "endedAt": "2024-03-15T14:30:00Z"
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `activityType` | Required. String (max 255 chars) |
| `taskId` | Optional. UUID of the associated task |
| `farmId` | Optional. UUID of the farm |
| `plotId` | Optional. UUID of the plot |
| `cropPlanId` | Optional. UUID of the crop plan |
| `cultivationId` | Optional. UUID of the cultivation |
| `executorId` | Optional. UUID of the user who performed the activity |
| `description` | Optional. Text description |
| `attachments` | Optional. JSONB object for file attachments |
| `geoLocation` | Optional. GeoJSON Point for activity location |
| `labourCount` | Optional. Number of workers involved |
| `labourHours` | Optional. Total labour hours |
| `inputUsage` | Optional. JSONB object tracking materials used |
| `machineryUsage` | Optional. JSONB object tracking equipment used |
| `startedAt` | Optional. ISO 8601 datetime when activity started |
| `endedAt` | Optional. ISO 8601 datetime when activity ended |
| `status` | Optional. Status string for the activity |

**Response:** `201 Created`
```json
{
  "id": "activity-uuid",
  "activityType": "Irrigation",
  "taskId": "task-uuid",
  "farmId": "farm-uuid",
  "plotId": "plot-uuid",
  "executorId": "user-uuid",
  "description": "Completed irrigation for tomato plants",
  "labourCount": 3,
  "labourHours": 6.5,
  "startedAt": "2024-03-15T08:00:00Z",
  "endedAt": "2024-03-15T14:30:00Z",
  "createdAt": "2024-03-15T14:35:00Z"
}
```

### List Activities

**Endpoint:** `GET /activities`

**Query Parameters:**
- `taskId` (optional): Filter by task - comma-separated UUIDs for multiple
- `farmId` (optional): Filter by farm - comma-separated UUIDs for multiple
- `plotId` (optional): Filter by plot - comma-separated UUIDs for multiple
- `cropPlanId` (optional): Filter by crop plan - comma-separated UUIDs for multiple
- `cultivationId` (optional): Filter by cultivation - comma-separated UUIDs for multiple
- `executorId` (optional): Filter by executor - comma-separated UUIDs for multiple
- `createdFrom` (optional): Filter activities created on or after this ISO 8601 date
- `createdTo` (optional): Filter activities created on or before this ISO 8601 date
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example:**
```
GET /activities?farmId=uuid-1,uuid-2&createdFrom=2024-01-01&page=1&limit=10
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "activity-id-1",
      "activityType": "Irrigation",
      "description": "Completed irrigation for tomato plants",
      "task": {
        "id": "task-id-1",
        "taskTitle": "Irrigate tomato plots"
      },
      "farm": {
        "id": "farm-id-123",
        "farmName": "Green Valley Farm"
      },
      "executor": {
        "id": "user-id-456",
        "username": "johndoe"
      },
      "createdAt": "2024-03-15T18:30:00Z"
    }
  ],
  "meta": {
    "total": 25,
    "page": 1,
    "limit": 10,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### Get Activity by ID

**Endpoint:** `GET /activities/:id`

### Update Activity

**Endpoint:** `PATCH /activities/:id`

**Request Body:**
```json
{
  "description": "Updated description",
  "attachments": {
    "photos": ["url1", "url2", "url3"]
  }
}
```

**Response:** `200 OK`

### Delete Activity

**Endpoint:** `DELETE /activities/:id`

**Response:** `200 OK`

## Cultivations API

Track cultivation cycles for crop plans.

### Create Cultivation

**Endpoint:** `POST /cultivations`

**Request Body:**
```json
{
  "cropPlanId": "crop-plan-uuid",
  "cropVarietyId": "variety-uuid",
  "plotId": "plot-uuid",
  "startDate": "2024-03-01",
  "endDate": "2024-06-15",
  "stage": "sowing",
  "notes": "Spring planting cycle"
}
```

**Response:** `201 Created`

### List Cultivations

**Endpoint:** `GET /cultivations`

**Query Parameters:**
- `cropPlanId` (optional): Filter by crop plan
- `plotId` (optional): Filter by plot
- `farmId` (optional): Filter by farm
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "cultivation-id-1",
      "cropPlan": {
        "id": "crop-plan-id-1"
      },
      "cropVariety": {
        "id": "variety-uuid",
        "varietyName": "Cherry Tomato"
      },
      "plot": {
        "id": "plot-uuid",
        "plotCode": "PLOT-A1",
        "plotName": "Plot A1"
      },
      "stage": "vegetative",
      "startDate": "2024-03-01",
      "endDate": null,
      "notes": "Spring planting cycle",
      "createdAt": "2024-03-01T10:00:00Z"
    }
  ],
  "meta": {
    "total": 15,
    "page": 1,
    "limit": 10,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### Get Cultivation by ID

**Endpoint:** `GET /cultivations/:id`

### Update Cultivation

**Endpoint:** `PATCH /cultivations/:id`

**Request Body:**
```json
{
  "stage": "flowering",
  "notes": "Entered flowering stage"
}
```

### Delete Cultivation

**Endpoint:** `DELETE /cultivations/:id`

### Cultivation Stages

- `sowing` - Seeds planted
- `germination` - Seeds sprouting
- `vegetative` - Plant growth phase
- `flowering` - Flower development
- `fruiting` - Fruit development
- `maturation` - Ripening phase
- `harvesting` - Harvest time
- `post_harvest` - After harvest activities

## File Upload API

Upload files to AWS S3.

### Upload Single File

**Endpoint:** `POST /upload/file`

**Content-Type:** `multipart/form-data`

**Query Parameters:**
- `folder` (optional): Target folder in S3 (default: `uploads`)
- `type` (optional): File type filter. Values: `image`, `video`, `document`, `all` (default: `all`)

**Form Data:**
- `file`: File to upload

**Example:**
```
POST /upload/file?folder=avatars&type=image
```

**Response:** `201 Created`
```json
{
  "message": "File uploaded successfully",
  "file": {
    "fileUrl": "https://s3.amazonaws.com/bucket/avatars/abc123.jpg",
    "fileName": "abc123.jpg",
    "originalName": "photo.jpg",
    "mimeType": "image/jpeg",
    "size": 153600
  }
}
```

**Error Responses:**
- `400 Bad Request` - No file uploaded or invalid file type for the specified `type` filter

### Upload Multiple Files

**Endpoint:** `POST /upload/files`

**Content-Type:** `multipart/form-data`

**Query Parameters:**
- `folder` (optional): Target folder in S3 (default: `uploads`)
- `type` (optional): File type filter. Values: `image`, `video`, `document`, `all` (default: `all`)

**Form Data:**
- `files`: Multiple files (max 10)

**Example:**
```
POST /upload/files?folder=gallery&type=image
```

**Response:** `201 Created`
```json
{
  "message": "Files uploaded successfully",
  "files": [
    {
      "fileUrl": "https://s3.amazonaws.com/bucket/gallery/abc123.jpg",
      "fileName": "abc123.jpg",
      "originalName": "photo1.jpg",
      "mimeType": "image/jpeg",
      "size": 153600
    },
    {
      "fileUrl": "https://s3.amazonaws.com/bucket/gallery/def456.jpg",
      "fileName": "def456.jpg",
      "originalName": "photo2.jpg",
      "mimeType": "image/jpeg",
      "size": 204800
    }
  ]
}
```

**Supported File Types by Category:**

| Type | Allowed MIME Types |
|------|-------------------|
| `image` | image/jpeg, image/png, image/gif, image/webp |
| `video` | video/mp4, video/quicktime, video/x-msvideo |
| `document` | application/pdf, application/msword, application/vnd.openxmlformats-officedocument.* |
| `all` | All of the above |

**Maximum File Size:** 50MB per file

### Get Pre-signed Upload URL

Generate a pre-signed URL for direct client-side upload to S3.

**Endpoint:** `GET /upload/presigned-url`

**Query Parameters:**
- `fileName` (required): Name of the file to upload
- `contentType` (required): MIME type of the file (e.g., `image/jpeg`)
- `folder` (optional): Target folder in S3 (default: `uploads`)
- `expiresIn` (optional): URL expiration time in seconds (default: 3600, max: 604800 / 7 days)

**Example:**
```
GET /upload/presigned-url?fileName=photo.jpg&contentType=image/jpeg&folder=avatars&expiresIn=3600
```

**Response:** `200 OK`
```json
{
  "message": "Pre-signed upload URL generated successfully",
  "data": {
    "uploadUrl": "https://s3.amazonaws.com/bucket/avatars/uuid-photo.jpg?X-Amz-...",
    "fileUrl": "https://s3.amazonaws.com/bucket/avatars/uuid-photo.jpg",
    "fileName": "uuid-photo.jpg",
    "expiresIn": 3600
  }
}
```

**Error Responses:**
- `400 Bad Request` - Missing `fileName` or `contentType`, or invalid `expiresIn`

## Sensor & IoT API

Manage sensors, data streams, and observations.

### Asset Types

#### Create Asset Type

**Endpoint:** `POST /asset-types`

**Request Body:**
```json
{
  "name": "Temperature Sensor",
  "description": "Sensors for measuring temperature",
  "metadata": {
    "category": "environmental"
  }
}
```

**Response:** `201 Created`

#### List Asset Types

**Endpoint:** `GET /asset-types`

**Response:** `200 OK`
```json
[
  {
    "id": "type-id-1",
    "name": "Temperature Sensor",
    "description": "Sensors for measuring temperature",
    "metadata": { "category": "environmental" },
    "createdAt": "2024-03-15T10:00:00Z"
  }
]
```

#### Get Asset Type by ID

**Endpoint:** `GET /asset-types/:id`

#### Update Asset Type

**Endpoint:** `PATCH /asset-types/:id`

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description"
}
```

**Response:** `200 OK`

#### Delete Asset Type

**Endpoint:** `DELETE /asset-types/:id`

**Response:** `200 OK`

---

### Assets

#### Create Asset (Sensor/Device)

**Endpoint:** `POST /assets`

**Request Body:**
```json
{
  "name": "Temperature Sensor 01",
  "assetTypeId": "type-id-1",
  "serialNumber": "TEMP-001",
  "manufacturer": "SensorCo",
  "model": "T-100",
  "status": "ACTIVE",
  "metadata": {
    "location": "Greenhouse A",
    "installDate": "2024-01-15"
  }
}
```

**Response:** `201 Created`

#### List Assets

**Endpoint:** `GET /assets`

**Query Parameters:**
- `assetTypeId` (optional): Filter by asset type ID

#### Get Assets by Entity

**Endpoint:** `GET /assets/by-entity`

**Query Parameters:**
- `entityType`: FARM or PLOT
- `entityId`: ID of the farm or plot

**Example:**
```
GET /assets/by-entity?entityType=FARM&entityId=farm-id-123
```

#### Get Asset by ID

**Endpoint:** `GET /assets/:id`

#### Update Asset

**Endpoint:** `PATCH /assets/:id`

#### Delete Asset

**Endpoint:** `DELETE /assets/:id`

---

### Asset Assignments

Manage assignment of assets to entities (farms, plots).

#### Assign Asset to Entity

**Endpoint:** `POST /asset-assignments/assign`

**Request Body:**
```json
{
  "assetId": "asset-uuid",
  "entityType": "FARM",
  "entityId": "farm-uuid",
  "entityName": "Green Valley Farm",
  "assignedFrom": "2024-03-15T00:00:00Z"
}
```

**Response:** `201 Created`

#### End Assignment

**Endpoint:** `PATCH /asset-assignments/end/:id`

**Request Body:**
```json
{
  "assignedTo": "2024-03-20T00:00:00Z"
}
```

**Response:** `200 OK`

#### Get Active Assignments for Asset

**Endpoint:** `GET /asset-assignments/active/:assetId`

**Response:** `200 OK`
```json
[
  {
    "id": "assignment-id-1",
    "assetId": "asset-uuid",
    "entityType": "FARM",
    "entityId": "farm-uuid",
    "entityName": "Green Valley Farm",
    "assignedFrom": "2024-03-15T00:00:00Z",
    "assignedTo": null
  }
]
```

---

### Data Streams

#### Create Data Stream

**Endpoint:** `POST /data-streams`

**Request Body:**
```json
{
  "assetId": "asset-id-1",
  "streamName": "temperature",
  "unit": "celsius",
  "description": "Temperature readings",
  "metadata": {
    "sampleRate": "5min"
  }
}
```

**Response:** `201 Created`

#### Get Data Streams by Asset

**Endpoint:** `GET /data-streams/by-asset/:assetId`

#### Get Data Stream by ID

**Endpoint:** `GET /data-streams/:id`

#### Update Data Stream

**Endpoint:** `PATCH /data-streams/:id`

**Request Body:**
```json
{
  "streamName": "updated_stream_name",
  "unit": "fahrenheit",
  "description": "Updated description"
}
```

**Response:** `200 OK`

#### Get Data Stream by Name

**Endpoint:** `GET /data-streams/by-name/:streamName`

**Query Parameters:**
- `isForecast` (optional): Filter by forecast status. Values: `true`, `false`

#### Get Unique Stream Names

**Endpoint:** `GET /data-streams/unique-names/list`

**Response:** `200 OK`
```json
[
  "temperature",
  "humidity",
  "soil_moisture",
  "rainfall"
]
```

---

### Observations

#### Create Observation

**Endpoint:** `POST /observations`

**Request Body:**
```json
{
  "dataStreamId": "stream-id-1",
  "value": 23.5,
  "timestamp": "2024-03-15T14:30:00Z",
  "quality": "GOOD",
  "metadata": {
    "batteryLevel": 85
  }
}
```

**Response:** `201 Created`

#### Create Batch Observations

**Endpoint:** `POST /observations/batch`

**Request Body:**
```json
{
  "observations": [
    {
      "dataStreamId": "stream-id-1",
      "value": 23.5,
      "timestamp": "2024-03-15T14:30:00Z"
    },
    {
      "dataStreamId": "stream-id-1",
      "value": 23.7,
      "timestamp": "2024-03-15T14:35:00Z"
    }
  ]
}
```

**Response:** `201 Created`

#### MQTT Data Ingestion

**Endpoint:** `POST /observations/mqtt/ingest`

**Authorization:** Basic Auth (MQTT credentials)

**Request Body:**
```json
{
  "streamName": "temperature",
  "value": 23.5,
  "timestamp": "2024-03-15T14:30:00Z",
  "entityType": "FARM",
  "entityId": "farm-id-123"
}
```

#### Get Observations by Stream

**Endpoint:** `GET /observations/by-stream/:streamId`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `from` | string | Start timestamp (ISO 8601, e.g., `2025-10-31T10:30:00Z`) |
| `to` | string | End timestamp (ISO 8601, e.g., `2025-10-31T23:59:59Z`) |
| `limit` | number | Max results to return |
| `orderBy` | string | Sort order: `ASC` or `DESC` |

**Example:**
```
GET /observations/by-stream/stream-id-1?from=2024-03-01T00:00:00Z&to=2024-03-31T23:59:59Z&limit=1000&orderBy=DESC
```

**Response:** `200 OK`
```json
[
  {
    "id": "obs-id-1",
    "value": 23.5,
    "observedAt": "2024-03-15T14:30:00Z",
    "createdAt": "2024-03-15T14:30:05Z"
  },
  {
    "id": "obs-id-2",
    "value": 23.7,
    "observedAt": "2024-03-15T14:35:00Z",
    "createdAt": "2024-03-15T14:35:02Z"
  }
]
```

#### Get Observations by Stream and Entity

**Endpoint:** `GET /observations/by-stream-and-entity/:streamId`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `entityType` | string | Required. Entity type (e.g., `FARM`, `PLOT`) |
| `entityId` | string | Required. Entity UUID |
| `fromObservedAt` | string | Filter by observation time start (ISO 8601) |
| `toObservedAt` | string | Filter by observation time end (ISO 8601) |
| `fromCreatedAt` | string | Filter by creation time start (ISO 8601) |
| `toCreatedAt` | string | Filter by creation time end (ISO 8601) |
| `date` | string | Query for a specific day (ISO 8601 date or datetime, e.g., `2024-03-15`) |
| `limit` | number | Max results to return |
| `orderBy` | string | Sort order: `ASC` or `DESC` |

**Example:**
```
GET /observations/by-stream-and-entity/stream-id-1?entityType=FARM&entityId=farm-uuid&date=2024-03-15&orderBy=DESC
```

#### Get Observations by Stream Name

**Endpoint:** `GET /observations/by-stream-name/:streamName`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `from` | string | Start timestamp (ISO 8601) |
| `to` | string | End timestamp (ISO 8601) |
| `date` | string | Query for a specific day (ISO 8601) |
| `limit` | number | Max results to return |
| `orderBy` | string | Sort order: `ASC` or `DESC` |

#### Get Stream Names by Entity

**Endpoint:** `GET /observations/streams-by-entity`

Get unique stream names that have observations for a specific entity.

**Query Parameters:**
- `entityType`: Required. Entity type (e.g., `FARM`, `PLOT`)
- `entityId`: Required. Entity UUID

**Response:** `200 OK`
```json
["temperature", "humidity", "soil_moisture"]
```

#### Get Observation Values (Aggregated)

**Endpoint:** `GET /observations/values`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `streamName` | string | Required. Stream name in snake_case (e.g., `temperature`, `soil_moisture`) |
| `entityType` | string | Required. Entity type (e.g., `FARM`, `PLOT`) |
| `entityId` | string | Required. Entity UUID |
| `observedFrom` | string | Required. Start timestamp (ISO 8601) |
| `observedTo` | string | Required. End timestamp (ISO 8601) |
| `aggregationTypes` | string | Comma-separated list: `min`, `max`, `avg`, `sum` (optional, defaults to all) |
| `interval` | string | Time interval. Shorthand: `1h`, `5m`, `1d` OR full: `1 hour`, `30 minutes` (optional) |
| `qualityFlag` | number | Filter by quality flag (<= value, default: 0). Only observations with quality flag at or below this value are included (optional) |

**Example:**
```
GET /observations/values?streamName=temperature&entityType=FARM&entityId=farm-uuid&observedFrom=2024-03-15T00:00:00Z&observedTo=2024-03-16T00:00:00Z&aggregationTypes=min,max,avg&interval=1h&qualityFlag=0
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "timestamp": "2024-03-15T14:00:00Z",
      "min": 22.1,
      "max": 25.3,
      "avg": 23.6
    },
    {
      "timestamp": "2024-03-15T15:00:00Z",
      "min": 23.0,
      "max": 26.1,
      "avg": 24.1
    }
  ]
}
```

#### Get Aggregation Metadata

**Endpoint:** `GET /observations/aggregation-metadata`

Returns metadata about available aggregation options.

**Response:** `200 OK`
```json
{
  "supportedAggregations": ["min", "max", "avg", "sum"],
  "supportedIntervals": ["1m", "5m", "15m", "30m", "1h", "6h", "12h", "1d", "1w"]
}
```

## Forecasts API

Manage weather and environmental forecasts.

### Create Forecast Run

Create a new forecast run (a batch of forecast values from a specific model execution).

**Endpoint:** `POST /forecasts/runs`

**Request Body:**
```json
{
  "modelName": "weather_forecast_v1",
  "runAt": "2024-03-15T00:00:00Z",
  "metadata": {
    "source": "OpenWeather",
    "resolution": "hourly"
  }
}
```

**Response:** `201 Created`

### Add Forecast Value

Add a single forecast value to a run.

**Endpoint:** `POST /forecasts/values`

**Request Body:**
```json
{
  "forecastRunId": "run-uuid",
  "dataStreamId": "stream-uuid",
  "entityType": "FARM",
  "entityId": "farm-uuid",
  "value": 25.5,
  "validFrom": "2024-03-16T12:00:00Z",
  "validTo": "2024-03-16T13:00:00Z"
}
```

**Response:** `201 Created`

### Add Batch Forecast Values

Add multiple forecast values at once.

**Endpoint:** `POST /forecasts/values/batch`

**Request Body:**
```json
{
  "values": [
    {
      "forecastRunId": "run-uuid",
      "dataStreamId": "stream-uuid",
      "entityType": "FARM",
      "entityId": "farm-uuid",
      "value": 25.5,
      "validFrom": "2024-03-16T12:00:00Z",
      "validTo": "2024-03-16T13:00:00Z"
    },
    {
      "forecastRunId": "run-uuid",
      "dataStreamId": "stream-uuid",
      "entityType": "FARM",
      "entityId": "farm-uuid",
      "value": 26.0,
      "validFrom": "2024-03-16T13:00:00Z",
      "validTo": "2024-03-16T14:00:00Z"
    }
  ]
}
```

**Response:** `201 Created`

### Get Forecast Values by Stream

**Endpoint:** `GET /forecasts/values/by-stream/:streamId`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `from` | string | Start timestamp (ISO 8601) |
| `to` | string | End timestamp (ISO 8601) |
| `limit` | number | Max results to return |

### Get Forecast Values by Stream and Entity

**Endpoint:** `GET /forecasts/values/by-stream-and-entity/:streamId`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `entityType` | string | Required. Entity type (e.g., `FARM`, `PLOT`) |
| `entityId` | string | Required. Entity UUID |
| `fromValidFrom` | string | Filter by validity start time (ISO 8601) |
| `toValidFrom` | string | Filter by validity end time (ISO 8601) |
| `fromCreatedAt` | string | Filter by creation time start (ISO 8601) |
| `toCreatedAt` | string | Filter by creation time end (ISO 8601) |
| `date` | string | Query for a specific day (ISO 8601) |
| `limit` | number | Max results to return |

### Get Forecast Stream Names by Entity

**Endpoint:** `GET /forecasts/streams-by-entity`

Get unique stream names that have forecast values for a specific entity.

**Query Parameters:**
- `entityType`: Required. Entity type (e.g., `FARM`, `PLOT`)
- `entityId`: Required. Entity UUID

**Response:** `200 OK`
```json
["temperature", "precipitation", "wind_speed", "humidity"]
```

### Get Forecast Values

Get forecast values for a specific stream and entity with flexible time ranges.

**Endpoint:** `GET /forecasts/values`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `streamName` | string | Required. Stream name in snake_case (e.g., `air_pressure_at_sea_level`) |
| `entityType` | string | Required. Entity type (e.g., `FARM`, `PLOT`) |
| `entityId` | string | Required. Entity UUID |
| `forecastFrom` | string | Start of forecast period (ISO 8601). Default: now |
| `forecastTo` | string | End of forecast period (ISO 8601). Default: 7 days from now |
| `forecastedAt` | string | Use forecast run closest to this time (ISO 8601) |

**Example:**
```
GET /forecasts/values?streamName=temperature&entityType=FARM&entityId=farm-uuid&forecastFrom=2024-03-16T00:00:00Z&forecastTo=2024-03-17T00:00:00Z
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "value": 24.5,
      "validFrom": "2024-03-16T00:00:00Z",
      "validTo": "2024-03-16T01:00:00Z",
      "forecastedAt": "2024-03-15T12:00:00Z"
    },
    {
      "value": 23.8,
      "validFrom": "2024-03-16T01:00:00Z",
      "validTo": "2024-03-16T02:00:00Z",
      "forecastedAt": "2024-03-15T12:00:00Z"
    }
  ],
  "meta": {
    "streamName": "temperature",
    "entityType": "FARM",
    "entityId": "farm-uuid",
    "forecastRunAt": "2024-03-15T12:00:00Z"
  }
}
```

## Task Categories API

Manage task categories for organizing and classifying tasks.

### Create Task Category

**Endpoint:** `POST /task-categories`

**Request Body:**
```json
{
  "categoryName": "Irrigation",
  "description": "Tasks related to watering and irrigation systems",
  "requiredEntities": {
    "farm": true,
    "plot": false,
    "cultivation": false
  }
}
```

**Field Validation:**
| Field | Constraints |
|-------|-------------|
| `categoryName` | Required. String |
| `description` | Optional. String |
| `requiredEntities` | Optional. Object with boolean values indicating which entities are required for tasks in this category |

**Response:** `201 Created`
```json
{
  "id": "category-uuid",
  "categoryName": "Irrigation",
  "description": "Tasks related to watering and irrigation systems",
  "requiredEntities": {
    "farm": true,
    "plot": false,
    "cultivation": false
  },
  "createdAt": "2024-03-15T10:00:00Z",
  "updatedAt": "2024-03-15T10:00:00Z"
}
```

### List Task Categories

**Endpoint:** `GET /task-categories`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "category-uuid-1",
      "categoryName": "Irrigation",
      "description": "Tasks related to watering",
      "requiredEntities": { "farm": true },
      "createdAt": "2024-03-15T10:00:00Z"
    },
    {
      "id": "category-uuid-2",
      "categoryName": "Harvesting",
      "description": "Harvest-related tasks",
      "requiredEntities": { "farm": true, "plot": true },
      "createdAt": "2024-03-16T10:00:00Z"
    }
  ],
  "meta": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Get Task Category by ID

**Endpoint:** `GET /task-categories/:id`

**Response:** `200 OK`
```json
{
  "id": "category-uuid",
  "categoryName": "Irrigation",
  "description": "Tasks related to watering and irrigation systems",
  "requiredEntities": {
    "farm": true,
    "plot": false
  },
  "createdAt": "2024-03-15T10:00:00Z",
  "updatedAt": "2024-03-15T10:00:00Z"
}
```

### Update Task Category

**Endpoint:** `PATCH /task-categories/:id`

**Request Body:**
```json
{
  "categoryName": "Irrigation & Watering",
  "description": "Updated description"
}
```

**Response:** `200 OK`

### Delete Task Category

**Endpoint:** `DELETE /task-categories/:id`

**Response:** `200 OK`

## Error Responses

All error responses follow a standardized structure with error codes for programmatic handling:

### Error Response Structure

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errorCode": "ERR_1002",
  "errors": [
    {
      "field": "email",
      "message": "Email must be a valid email address"
    }
  ],
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/users",
  "method": "POST"
}
```

### Error Codes Reference

The API uses standardized error codes in the format `ERR_XXXX` for consistent error handling.

#### Generic Errors (1000-1999)

| Code | Name | HTTP Status | Description |
|------|------|-------------|-------------|
| `ERR_1000` | INTERNAL_SERVER_ERROR | 500 | Unexpected server error |
| `ERR_1001` | BAD_REQUEST | 400 | Invalid request format |
| `ERR_1002` | VALIDATION_ERROR | 400 | Request validation failed |
| `ERR_1003` | NOT_FOUND | 404 | Resource not found |
| `ERR_1004` | CONFLICT | 409 | Resource conflict (e.g., duplicate) |
| `ERR_1005` | UNPROCESSABLE_ENTITY | 422 | Valid but unprocessable request |
| `ERR_1006` | TOO_MANY_REQUESTS | 429 | Rate limit exceeded |
| `ERR_1007` | SERVICE_UNAVAILABLE | 503 | Service temporarily unavailable |

#### Authentication Errors (2000-2999)

| Code | Name | HTTP Status | Description |
|------|------|-------------|-------------|
| `ERR_2000` | UNAUTHORIZED | 401 | Authentication required |
| `ERR_2001` | INVALID_CREDENTIALS | 401 | Invalid email or password |
| `ERR_2002` | TOKEN_EXPIRED | 401 | Access token has expired |
| `ERR_2003` | TOKEN_INVALID | 401 | Access token is invalid |
| `ERR_2004` | TOKEN_MISSING | 401 | Authorization header missing |
| `ERR_2005` | REFRESH_TOKEN_INVALID | 401 | Refresh token is invalid |
| `ERR_2006` | REFRESH_TOKEN_EXPIRED | 401 | Refresh token has expired |
| `ERR_2007` | SESSION_EXPIRED | 401 | Session has expired |
| `ERR_2008` | ACCOUNT_DISABLED | 403 | Account has been disabled |
| `ERR_2009` | ACCOUNT_LOCKED | 403 | Account is locked |
| `ERR_2010` | EMAIL_NOT_VERIFIED | 403 | Email verification required |

#### Authorization Errors (3000-3999)

| Code | Name | HTTP Status | Description |
|------|------|-------------|-------------|
| `ERR_3000` | FORBIDDEN | 403 | Access forbidden |
| `ERR_3001` | INSUFFICIENT_PERMISSIONS | 403 | User lacks required permissions |
| `ERR_3002` | ROLE_NOT_FOUND | 404 | Specified role not found |
| `ERR_3003` | PERMISSION_DENIED | 403 | Permission denied for this action |

#### User Errors (4000-4999)

| Code | Name | HTTP Status | Description |
|------|------|-------------|-------------|
| `ERR_4000` | USER_NOT_FOUND | 404 | User not found |
| `ERR_4001` | USER_ALREADY_EXISTS | 409 | User already exists |
| `ERR_4006` | USERNAME_TAKEN | 409 | Username is already taken |
| `ERR_4007` | EMAIL_TAKEN | 409 | Email is already registered |
| `ERR_4008` | WEAK_PASSWORD | 400 | Password does not meet requirements |
| `ERR_4009` | PASSWORD_MISMATCH | 400 | Password confirmation mismatch |

#### Resource Errors (5000-11999)

| Code Range | Resource | Description |
|------------|----------|-------------|
| `ERR_5000-5005` | Farm | Farm-related errors |
| `ERR_6000-6006` | Plot | Plot-related errors (includes geometry errors) |
| `ERR_7000-7005` | Crop | Crop-related errors |
| `ERR_8000-8005` | Crop Plan | Crop plan-related errors |
| `ERR_9000-9006` | Task | Task-related errors |
| `ERR_10000-10004` | Activity | Activity/proof-related errors |
| `ERR_11000-11004` | File Upload | File upload errors |

#### System Errors (12000-13999)

| Code | Name | HTTP Status | Description |
|------|------|-------------|-------------|
| `ERR_12000` | DATABASE_ERROR | 500 | Database operation failed |
| `ERR_12004` | CONSTRAINT_VIOLATION | 400 | Database constraint violated |
| `ERR_12005` | DUPLICATE_ENTRY | 409 | Duplicate database entry |
| `ERR_13000` | EXTERNAL_SERVICE_ERROR | 502 | External service failure |
| `ERR_13002` | TIMEOUT | 504 | Request timeout |

### Example Error Responses

#### 400 Bad Request (Validation)

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errorCode": "ERR_1002",
  "errors": [
    { "field": "email", "message": "Email must be a valid email address" },
    { "field": "password", "message": "Password must be at least 8 characters" }
  ],
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/users"
}
```

#### 401 Unauthorized

```json
{
  "success": false,
  "statusCode": 401,
  "message": "Invalid credentials",
  "errorCode": "ERR_2001",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/auth/login"
}
```

#### 403 Forbidden

```json
{
  "success": false,
  "statusCode": 403,
  "message": "Insufficient permissions",
  "errorCode": "ERR_3001",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/users/123"
}
```

#### 404 Not Found

```json
{
  "success": false,
  "statusCode": 404,
  "message": "User with ID 'xyz' not found",
  "errorCode": "ERR_4000",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/users/xyz"
}
```

#### 409 Conflict

```json
{
  "success": false,
  "statusCode": 409,
  "message": "Email already exists",
  "errorCode": "ERR_4007",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/users"
}
```

#### 500 Internal Server Error

```json
{
  "success": false,
  "statusCode": 500,
  "message": "An unexpected error occurred",
  "errorCode": "ERR_1000",
  "timestamp": "2024-03-15T10:30:00.000Z",
  "path": "/api/resource"
}
```

## Pagination

List endpoints support pagination with consistent query parameters:

**Query Parameters:**
- `page`: Page number (1-indexed, default: 1)
- `limit`: Items per page (default: 10, max: 100)

**Response Format:**
```json
{
  "data": [...],
  "meta": {
    "total": 150,
    "page": 2,
    "limit": 20,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPreviousPage": true
  }
}
```

**Meta Fields:**
| Field | Type | Description |
|-------|------|-------------|
| `total` | number | Total number of records |
| `page` | number | Current page number |
| `limit` | number | Items per page |
| `totalPages` | number | Total number of pages |
| `hasNextPage` | boolean | Whether there is a next page (`page < totalPages`) |
| `hasPreviousPage` | boolean | Whether there is a previous page (`page > 1`) |

**Example:**
```
GET /users?page=2&limit=50
```

### Array Query Parameters

Many list endpoints support filtering by multiple values. These use **comma-separated values** in a single parameter (not repeated parameters).

**Format:**
```
?paramName=value1,value2,value3
```

**Supported array parameters:**
- `farmId` - Filter by multiple farms
- `plotId` - Filter by multiple plots
- `taskId` - Filter by multiple tasks
- `cropPlanId` - Filter by multiple crop plans
- `cultivationId` - Filter by multiple cultivations
- `executorId` - Filter by multiple executors
- `categoryId` - Filter by multiple categories
- `assigneeId` - Filter by multiple assignees
- `status` - Filter by multiple statuses

**Example - Filter tasks by multiple farms:**
```
GET /tasks?farmId=uuid-1,uuid-2,uuid-3&status=todo,in_progress&page=1&limit=20
```

**Incorrect format (will cause errors):**
```
GET /tasks?farmId=uuid-1&farmId=uuid-2&farmId=uuid-3
```

> **Note:** Each UUID in the comma-separated list is validated. If any UUID is invalid, the request will fail with a `400 Bad Request` error.

## Global Features

### Audit Logging

All mutation operations (POST, PUT, PATCH, DELETE) are automatically logged via a global `AuditInterceptor`. Audit logs capture:

- **User ID**: Who performed the action
- **Action**: The HTTP method and endpoint
- **Entity**: The affected resource type and ID
- **Timestamp**: When the action occurred
- **IP Address**: Client IP address
- **User Agent**: Client browser/application info
- **Changes**: Before/after values for updates

Audit logs are stored in the `audit_logs` table and can be queried for compliance and debugging purposes.

### Soft Deletes

All entities extend `BaseEntity` which provides soft delete functionality:

- DELETE operations set `deletedAt` timestamp instead of removing records
- Deleted records are automatically excluded from queries
- Records can be restored by clearing the `deletedAt` field
- Hard deletes require direct database access

**BaseEntity Fields:**
```typescript
{
  id: string,          // UUID primary key
  createdAt: Date,     // Auto-set on creation
  updatedAt: Date,     // Auto-updated on changes
  deletedAt: Date | null  // Set on soft delete
}
```

### Authentication Flow

Most endpoints require JWT authentication. The flow is:

1. **Get encryption config**: `GET /app-config` (public)
2. **Login**: `POST /auth/login` with encrypted password (public)
3. **Use access token**: Include `Authorization: Bearer <token>` header
4. **Refresh when expired**: `POST /auth/refresh` with refresh token

**Token Lifetimes:**
- Access token: 15 days (actual validity)
- Refresh token: 15 days (actual validity), stored in database, can be revoked

> **Note:** The `expiresIn` field in auth responses returns `900` (seconds), but the actual token validity is 15 days. Clients should use the refresh token flow when receiving 401 responses rather than relying on the `expiresIn` value.

### Authorization

The API uses Role-Based Access Control (RBAC) with fine-grained permissions:

**Decorators:**
- `@Public()` - Endpoint accessible without authentication
- `@Roles('admin', 'moderator')` - Requires one of the specified roles
- `@RequirePermission('users:delete')` - Requires specific permission

**Permission Format:** `resource:action` (e.g., `farms:create`, `tasks:update`, `users:delete`)

**Guard Execution Order:**
1. `JwtAuthGuard` - Validates access token
2. `RolesGuard` - Checks user roles
3. `PermissionsGuard` - Checks specific permissions

### Geospatial Data

Farms and plots support geospatial data using PostGIS:

- **SRID 4326** (WGS84) coordinate system
- **Boundaries**: GeoJSON Polygon format
- **Locations**: GeoJSON Point format

**GeoJSON Example:**
```json
{
  "boundary": {
    "type": "Polygon",
    "coordinates": [
      [
        [-122.4194, 37.7749],
        [-122.4089, 37.7749],
        [-122.4089, 37.7649],
        [-122.4194, 37.7649],
        [-122.4194, 37.7749]
      ]
    ]
  },
  "location": {
    "type": "Point",
    "coordinates": [-122.4141, 37.7699]
  }
}
```

**Note:** Coordinates are in `[longitude, latitude]` order (GeoJSON standard).

## Summary

This API provides comprehensive functionality for agricultural management including:

- User authentication and authorization with RBAC
- Farm and plot management with geospatial support
- Crop planning and task management
- Evidence submission and review workflows
- IoT sensor data ingestion and querying
- File uploads to cloud storage

For interactive exploration, visit the Swagger UI at `/api/docs`.

For support or questions, refer to the project documentation or open an issue on GitHub.
