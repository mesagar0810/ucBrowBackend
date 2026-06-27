# API Documentation

Comprehensive documentation for all APIs based on actual backend implementation.

---

## Generalized Response Structure

All API responses follow a standardized JSON structure. The `data` field contains the actual resource payload described in the individual API sections below.

### 1. Standard Success Response
Used for single resource retrieval, creation, updates, and deletions.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation successful",
  "data": { ... }, // The resource object
  "timestamp": "2025-12-02T10:30:00.000Z",
  "path": "/api/resource"
}
```

### 2. Paginated Response
Used for list endpoints with pagination support.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Data retrieved successfully",
  "data": [ ... ], // Array of resources
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "timestamp": "2025-12-02T10:30:00.000Z",
  "path": "/api/resource"
}
```

### 3. Error Response
Used when an exception occurs or validation fails.

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Error description",
  "errorCode": "ERR_1001",
  "timestamp": "2025-12-02T10:30:00.000Z",
  "path": "/api/resource",
  "method": "POST",
  "errors": [ ... ] // Optional validation errors
}
```

> **Note**: The "Response" sections in the API documentation below describe the content of the `data` field.

---


## Authentication APIs

### POST /auth/login
**Description**: Authenticate user and get access/refresh tokens

**Body** (required):
- `email` (string, required): User email address
- `password` (string, required): User password (encrypted from frontend)

**Response**: Auth tokens and user information
- `accessToken` (string): JWT access token (expires in 15 days)
- `refreshToken` (string): JWT refresh token (expires in 15 days)
- `expiresIn` (number): Token expiry in seconds (900 = 15 minutes)
- `user` (object): User details

**Errors**:
- **401 Unauthorized** - `ERR_2001` (INVALID_CREDENTIALS): Invalid email or password
- **403 Forbidden** - `ERR_2008` (ACCOUNT_DISABLED): User account is not active
- **400 Bad Request**: Password decryption failed

---

### POST /auth/refresh
**Description**: Refresh access token using refresh token

**Body** (required):
- `refreshToken` (string, required): Valid refresh token

**Response**: New access and refresh tokens
- `accessToken` (string): New JWT access token
- `refreshToken` (string): New JWT refresh token
- `expiresIn` (number): Token expiry in seconds
- `user` (object): User details

**Errors**:
- **401 Unauthorized** - `ERR_2002` (TOKEN_EXPIRED): Refresh token is invalid or expired

---

### POST /auth/logout
**Description**: Logout and invalidate refresh token

**Body** (required):
- `refreshToken` (string, required): Refresh token to invalidate

**Response**: 204 No Content

**Errors**:
- None (silently succeeds even if token is invalid)

---

### POST /auth/me
**Description**: Get current authenticated user information

**Headers** (required):
- `Authorization` (string, required): Bearer token

**Response**:
- `id` (string): User ID
- `username` (string)
- `email` (string)
- `firstName` (string)
- `lastName` (string)
- `fullName` (string)
- `status` (string)
- `contactNo` (string, optional)
- `address` (string, optional)
- `profileImageUrl` (string, optional)
- `isEmailVerified` (boolean)
- `lastLoginAt` (string, optional)
- `createdAt` (string)

**Errors**:
- **401 Unauthorized** - `ERR_2003` (TOKEN_INVALID): Invalid or missing access token
- **401 Unauthorized**: Token expired (handled by JWT strategy)

---

### POST /auth/reset-password
**Description**: Reset password for authenticated user

**Headers** (required):
- `Authorization` (string, required): Bearer token

**Body** (required):
- `oldPassword` (string, required): Current password
- `newPassword` (string, required): New password (min 8 chars, must contain uppercase, lowercase, number, special character)

**Response**:
- `message` (string): "Password reset successfully"

**Errors**:
- **404 Not Found** - `ERR_4000` (USER_NOT_FOUND): User not found
- **401 Unauthorized** - `ERR_4009` (PASSWORD_MISMATCH): Invalid old password
- **400 Bad Request** - `ERR_1001` (BAD_REQUEST): New password must be different from old password

---

## Authentication Error Codes Reference

The following error codes are specifically used in authentication flows:

### 401 Unauthorized Errors
| Error Code | Constant | Description | Used In |
|------------|----------|-------------|---------|
| `ERR_2000` | UNAUTHORIZED | Generic unauthorized error (missing/invalid token) | Protected endpoints (default) |
| `ERR_2001` | INVALID_CREDENTIALS | Invalid email or password | POST /auth/login |
| `ERR_2002` | TOKEN_EXPIRED | Refresh token is invalid or expired | POST /auth/refresh |
| `ERR_2003` | TOKEN_INVALID | Access token is invalid or user not found | POST /auth/me, Protected endpoints |
| `ERR_4009` | PASSWORD_MISMATCH | Old password is incorrect | POST /auth/reset-password |

### 403 Forbidden Errors
| Error Code | Constant | Description | Used In |
|------------|----------|-------------|---------|
| `ERR_2008` | ACCOUNT_DISABLED | User account is not active | POST /auth/login |

### 409 Conflict Errors (Registration)
| Error Code | Constant | Description | Used In |
|------------|----------|-------------|---------|
| `ERR_4007` | EMAIL_TAKEN | Email already exists | POST /auth/register (disabled) |
| `ERR_4006` | USERNAME_TAKEN | Username already exists | POST /auth/register (disabled) |

### 400 Bad Request Errors
| Error Code | Constant | Description | Used In |
|------------|----------|-------------|---------|
| `ERR_1001` | BAD_REQUEST | Generic bad request (e.g., new password same as old) | POST /auth/reset-password |

### 404 Not Found Errors
| Error Code | Constant | Description | Used In |
|------------|----------|-------------|---------|
| `ERR_4000` | USER_NOT_FOUND | User not found | POST /auth/reset-password |

### Token Expiry Information
> [!WARNING]
> **Implementation Discrepancy**: There is a known mismatch between the configured token validity and the expiry values returned in the API response.

- **Access Token**: 
  - **Actual Validity**: 15 days (Configured as `15d` in backend)
  - **Response Value**: 900 seconds (15 minutes) - *The API response currently returns a hardcoded 900s value despite the token being valid for 15 days.*
- **Refresh Token**: 
  - **Actual Validity**: 15 days (Configured as `15d` in backend)
  - **Database Expiry**: 7 days (Hardcoded in service logic)
- **Token Cleanup**: Expired and revoked tokens are cleaned up periodically


---

## User Management APIs

### POST /users
**Description**: Create new user (Admin only)

**Body** (required):
- `username` (string, required): Min 3 chars, alphanumeric + underscore only
- `email` (string, required): Valid email
- `firstName` (string, required)
- `lastName` (string, required)
- `contactNo` (string, optional)
- `address` (string, optional)
- `profileImageUrl` (string, optional)
- `password` (string, required): Min 8 chars
- `status` (string, optional): User status enum ('active', 'inactive', 'suspended')
- `roleIds` (string[], required): Array of role UUIDs (at least one required)

**Response**: Created user object

---

### GET /users
**Description**: Get all users with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of users

---

### GET /users/active/list
**Description**: Get list of active users only

**Response**: Array of active users

---

### GET /users/:id
**Description**: Get user by ID

**Path Parameters**:
- `id` (UUID, required): User ID

**Response**: User object

---

### GET /users/:id/with-roles
**Description**: Get user with their assigned roles

**Path Parameters**:
- `id` (UUID, required): User ID

**Response**: User object with roles array

---

### GET /users/:id/with-roles-permissions
**Description**: Get user with roles and permissions

**Path Parameters**:
- `id` (UUID, required): User ID

**Response**: User object with roles and permissions

---

### PATCH /users/:id
**Description**: Update user (Admin/Moderator only)

**Path Parameters**:
- `id` (UUID, required): User ID

**Body** (all optional):
- `username` (string, optional): Min 3 chars, alphanumeric + underscore
- `email` (string, optional)
- `firstName` (string, optional)
- `lastName` (string, optional)
- `contactNo` (string, optional)
- `address` (string, optional)
- `profileImageUrl` (string, optional)
- `password` (string, optional): Min 8 chars
- `status` (string, optional)
- `roleIds` (string[], optional): Array of role UUIDs

**Response**: Updated user object

---

### DELETE /users/:id
**Description**: Delete user (requires users:delete permission)

**Path Parameters**:
- `id` (UUID, required): User ID

**Response**: 204 No Content

---

### POST /users/:id/verify-email
**Description**: Verify user email (Admin only)

**Path Parameters**:
- `id` (UUID, required): User ID

**Response**: Updated user object

---

### POST /users/:id/roles
**Description**: Assign roles to user (Admin only)

**Path Parameters**:
- `id` (UUID, required): User ID

**Body** (required):
- `roleIds` (string[], required): Array of role UUIDs

**Response**: User with updated roles

---

### POST /users/:id/farm-access
**Description**: Assign farm access to user (Admin only)

**Path Parameters**:
- `id` (UUID, required): User ID

**Body** (optional):
- `farmIds` (string[], optional): Array of farm UUIDs (null/undefined = all farms, [] = no farms, [uuid1, uuid2] = specific farms)

**Response**: User with updated farm access

---

### GET /users/:id/farm-access
**Description**: Get user's farm access

**Path Parameters**:
- `id` (UUID, required): User ID

**Response**: Array of accessible farms

---

### DELETE /users/:id/farm-access
**Description**: Revoke farm access from user (Admin only)

**Path Parameters**:
- `id` (UUID, required): User ID

**Body** (required):
- `farmIds` (string[], required): Array of farm UUIDs to revoke

**Response**: Updated user

---

## Farm Management APIs

### POST /farms
**Description**: Create new farm

**Body** (required):
- `farmName` (string, required): Farm name
- `odooId` (string, optional): Odoo ID
- `locationAddress` (string, optional): Farm address
- `ownerId` (string, optional): Owner user ID (UUID)
- `area` (number, optional): Farm area
- `areaUnit` (string, optional): Unit of measure enum
- `boundary` (object, optional): GeoJSON boundary
- `metadata` (object, optional): Additional metadata

**Response**: Created farm object

**Errors**:
- 404: Owner with specified ID not found

---

### GET /farms
**Description**: Get all farms with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of farms

---

### GET /farms/:id
**Description**: Get farm by ID

**Path Parameters**:
- `id` (UUID, required): Farm ID

**Response**: Farm object

**Errors**:
- 404: Farm with ID not found

---

### PATCH /farms/:id
**Description**: Update farm

**Path Parameters**:
- `id` (UUID, required): Farm ID

**Body** (all optional):
- `farmName` (string, optional)
- `odooId` (string, optional)
- `locationAddress` (string, optional)
- `ownerId` (string, optional)
- `area` (number, optional)
- `areaUnit` (string, optional)
- `boundary` (object, optional)
- `metadata` (object, optional)

**Response**: Updated farm object

---

### DELETE /farms/:id
**Description**: Delete farm

**Path Parameters**:
- `id` (UUID, required): Farm ID

**Response**: 204 No Content

---

## Plot Management APIs

### POST /plots
**Description**: Create new plot

**Body** (required):
- `farmId` (UUID, required): Farm ID
- `plotCode` (string, required): Unique plot code
- `plotName` (string, optional): Plot name
- `area` (number, optional): Plot area
- `cultivatedArea` (number, optional): Cultivated area
- `areaUnit` (string, optional): Unit of measure enum
- `boundary` (object, optional): GeoJSON boundary
- `metadata` (object, optional): Additional metadata

**Response**: Created plot object

---

### GET /plots
**Description**: Get all plots with optional farm filter

**Query Parameters**:
- `farmId` (UUID, optional): Filter by farm ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of plots

---

### GET /plots/:id
**Description**: Get plot by ID

**Path Parameters**:
- `id` (UUID, required): Plot ID

**Response**: Plot object

---

### PATCH /plots/:id
**Description**: Update plot

**Path Parameters**:
- `id` (UUID, required): Plot ID

**Body** (all optional):
- `farmId` (UUID, optional)
- `plotCode` (string, optional)
- `plotName` (string, optional)
- `area` (number, optional)
- `cultivatedArea` (number, optional)
- `areaUnit` (string, optional)
- `boundary` (object, optional)
- `metadata` (object, optional)

**Response**: Updated plot object

---

### DELETE /plots/:id
**Description**: Delete plot

**Path Parameters**:
- `id` (UUID, required): Plot ID

**Response**: 204 No Content

---

## Crop Management APIs

### POST /crops
**Description**: Create new crop

**Body** (required):
- `cropName` (string, required): Crop name

**Response**: Created crop object

---

### GET /crops
**Description**: Get all crops with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of crops

---

### GET /crops/:id
**Description**: Get crop by ID

**Path Parameters**:
- `id` (UUID, required): Crop ID

**Response**: Crop object

---

### PATCH /crops/:id
**Description**: Update crop

**Path Parameters**:
- `id` (UUID, required): Crop ID

**Body** (optional):
- `cropName` (string, optional): Crop name

**Response**: Updated crop object

---

### DELETE /crops/:id
**Description**: Delete crop

**Path Parameters**:
- `id` (UUID, required): Crop ID

**Response**: 204 No Content

---

### POST /crops/import
**Description**: Import crops and varieties from CSV file

**Body** (multipart/form-data):
- `file` (file, required): CSV file with crops and varieties data

**Response**:
- `message` (string): "Crops and varieties imported successfully"
- `created` (number): Number of records created
- `updated` (number): Number of records updated
- `skipped` (number): Number of records skipped
- `total` (number): Total records processed

**Errors**:
- 400: No file uploaded
- 400: Invalid file type (must be CSV)

---

## Variety Management APIs

### POST /varieties
**Description**: Create new crop variety

**Body** (required):
- `cropId` (UUID, required): Crop ID
- `varietyName` (string, required): Variety name
- `varietyCode` (string, optional): Variety code
- `harvestType` (string, required): Harvest type enum ('single_harvest', 'multi_harvest')
- `description` (string, optional): Description
- `cycles` (object, optional): Cycle information
  - `totalCycle` (number, optional)
  - `cropCycle` (number, optional)
  - `maturityCycleDays` (number, optional)
  - `growthCycleDays` (number, optional)
  - `harvestCycleDays` (number, optional)
  - `numberOfCropCycle` (number, optional)

**Response**: Created variety object

---

### GET /varieties
**Description**: Get all varieties with optional crop filter

**Query Parameters**:
- `cropId` (UUID, optional): Filter by crop ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of varieties

---

### GET /varieties/:id
**Description**: Get variety by ID

**Path Parameters**:
- `id` (UUID, required): Variety ID

**Response**: Variety object

---

### PATCH /varieties/:id
**Description**: Update variety

**Path Parameters**:
- `id` (UUID, required): Variety ID

**Body** (all optional):
- `cropId` (UUID, optional)
- `varietyName` (string, optional)
- `varietyCode` (string, optional)
- `harvestType` (string, optional): Harvest type enum ('single_harvest', 'multi_harvest')
- `description` (string, optional)
- `cycles` (object, optional)

**Response**: Updated variety object

---

### DELETE /varieties/:id
**Description**: Delete variety

**Path Parameters**:
- `id` (UUID, required): Variety ID

**Response**: 204 No Content

---

## Task Category APIs

### POST /task-categories
**Description**: Create new task category

**Body** (required):
- `categoryName` (string, required): Category name
- `description` (string, optional): Description
- `requiredEntities` (object, optional): Map of required entities

**Response**: Created task category object

---

### GET /task-categories
**Description**: Get all task categories with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of task categories

---

### GET /task-categories/:id
**Description**: Get task category by ID

**Path Parameters**:
- `id` (UUID, required): Task category ID

**Response**: Task category object

---

### PATCH /task-categories/:id
**Description**: Update task category

**Path Parameters**:
- `id` (UUID, required): Task category ID

**Body** (all optional):
- `categoryName` (string, optional)
- `description` (string, optional)
- `requiredEntities` (object, optional)

**Response**: Updated task category object

---

### DELETE /task-categories/:id
**Description**: Delete task category

**Path Parameters**:
- `id` (UUID, required): Task category ID

**Response**: 204 No Content

---

## Role Management APIs

### POST /roles
**Description**: Create new role (Admin only)

**Body** (required):
- `name` (string, required): Role name (min 2 chars)
- `description` (string, optional): Role description

**Response**: Created role object

---

### GET /roles
**Description**: Get all roles with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of roles

---

### GET /roles/:id
**Description**: Get role by ID

**Path Parameters**:
- `id` (UUID, required): Role ID

**Response**: Role object

---

### GET /roles/:id/with-permissions
**Description**: Get role with its permissions

**Path Parameters**:
- `id` (UUID, required): Role ID

**Response**: Role object with permissions array

---

### PATCH /roles/:id
**Description**: Update role (Admin only)

**Path Parameters**:
- `id` (UUID, required): Role ID

**Body** (all optional):
- `name` (string, optional): Min 2 chars
- `description` (string, optional)

**Response**: Updated role object

---

### DELETE /roles/:id
**Description**: Delete role (Admin only)

**Path Parameters**:
- `id` (UUID, required): Role ID

**Response**: 204 No Content

---

### POST /roles/:id/permissions
**Description**: Assign permissions to role (Admin only)

**Path Parameters**:
- `id` (UUID, required): Role ID

**Body** (required):
- `permissionIds` (string[], required): Array of permission UUIDs

**Response**: Role with updated permissions

---

## Task Management APIs

### POST /tasks
**Description**: Create new task

**Body**:
- `taskTitle` (string, required): Task title
- `taskDescription` (string, optional): Task description
- `categoryId` (string, required): Task category ID (UUID format)
- `mode` (string, optional): Task mode enum - 'draft' or 'published' (default: 'draft')
- `priority` (string, optional): Task priority enum - 'low', 'medium', 'high', or 'urgent' (default: 'medium')
- `assigneeId` (string, optional): User ID to assign task to (UUID format)
- `dueDate` (string, optional): Due date (ISO 8601 format)
- `scheduledDate` (string, optional): Scheduled date (ISO 8601 format)
- `farmId` (string, optional): Associated farm ID (UUID format)
- `plotId` (string, optional): Associated plot ID (UUID format)
- `cropPlanId` (string, optional): Associated crop plan ID (UUID format)
- `cultivationId` (string, optional): Associated cultivation ID (UUID format)
- `cropId` (string, optional): Associated crop ID (UUID format) - Legacy field
- `assignedAt` (string, optional): Assignment date (ISO 8601 format) - Legacy field
- `remarks` (string, optional): Additional remarks - Legacy field
- `metadata` (object, optional): Additional metadata as JSON object
- `attachments` (object, optional): Task attachments as JSON object

**Response** (201 Created): Task object with populated relations
```json
{
  "id": "uuid",
  "taskTitle": "string",
  "taskDescription": "string | null",
  "mode": "draft | published",
  "status": "todo | in_progress | on_hold | in_review | completed | cancelled",
  "priority": "low | medium | high | urgent",
  "dueDate": "ISO 8601 string | null",
  "completedAt": "ISO 8601 string | null",
  "startedAt": "ISO 8601 string | null",
  "cancelledAt": "ISO 8601 string | null",
  "cancellationReason": "string | null",
  "metadata": "object | null",
  "attachments": "object | null",
  "assignedAt": "ISO 8601 string | null",
  "scheduledDate": "ISO 8601 string | null",
  "remarks": "string | null",
  "createdAt": "ISO 8601 string",
  "updatedAt": "ISO 8601 string",
  "deletedAt": "ISO 8601 string | null",
  "category": {
    "id": "uuid",
    "categoryName": "string",
    "description": "string | null",
    "createdAt": "ISO 8601 string",
    "updatedAt": "ISO 8601 string"
  },
  "createdBy": {
    "id": "uuid",
    "username": "string",
    "email": "string",
    "firstName": "string | null",
    "lastName": "string | null",
    "status": "active | inactive | suspended"
  },
  "assignee": {
    "id": "uuid",
    "username": "string",
    "email": "string",
    "firstName": "string | null",
    "lastName": "string | null",
    "status": "active | inactive | suspended"
  } | null,
  "farm": {
    "id": "uuid",
    "farmName": "string",
    "locationAddress": "string | null",
    "area": "number | null",
    "areaUnit": "string | null"
  } | null,
  "plot": {
    "id": "uuid",
    "plotCode": "string",
    "plotName": "string | null",
    "area": "number | null",
    "cultivatedArea": "number | null",
    "areaUnit": "string | null"
  } | null,
  "cropPlan": {
    "id": "uuid",
    "planName": "string",
    "planType": "simulation | trial | actual",
    "status": "planned | in_progress | completed | cancelled",
    "notes": "string | null"
  } | null,
  "cultivation": {
    "id": "uuid",
    "stage": "sowing | germination | vegetative | flowering | fruiting | maturation | harvesting | post_harvest | null",
    "startDate": "ISO 8601 string | null",
    "endDate": "ISO 8601 string | null",
    "notes": "string | null"
  } | null,
  "crop": {
    "id": "uuid",
    "cropName": "string",
    "scientificName": "string | null"
  } | null
}
```

**Errors**:
- 404: Task Category with ID not found
- 404: User with ID not found (for assigneeId)
- 404: Farm with ID not found
- 404: Plot with ID not found
- 404: Crop Plan with ID not found
- 404: Cultivation with ID not found
- 404: Crop with ID not found

---

### GET /tasks
**Description**: Get all tasks with filtering and pagination. Use **timeline context** (`timelineContextFrom` / `timelineContextTo`) to return only tasks that were *active* during a date window (scheduled on or before the window end, and not completed/cancelled before the window start). All other filters apply on top of the timeline context.

**Query Parameters**:

**Timeline context** (optional; use together for "tasks active in range [a, b]"):
- `timelineContextFrom` (string, optional): Start of timeline window (ISO 8601). Include tasks still active on or after this date (not completed/cancelled before this date).
  - Example: `?timelineContextFrom=2024-03-01`
- `timelineContextTo` (string, optional): End of timeline window (ISO 8601). Include tasks scheduled on or before this date (or with no scheduled date).
  - Example: `?timelineContextTo=2024-03-07`

**Filters** (all optional; combine with timeline context; multiple values are comma-separated):
- `status` (string, optional): Filter by task status. **Supports multiple values** - 'todo', 'in_progress', 'on_hold', 'in_review', 'completed', or 'cancelled'
  - Single value: `?status=todo`
  - Multiple values: `?status=todo,in_progress,on_hold`
- `priority` (string, optional): Filter by task priority. **Supports multiple values** - 'low', 'medium', 'high', or 'urgent'
  - Example: `?priority=high,urgent`
- `assigneeId` (string, optional): Filter by assigned user ID. **Supports multiple values** (UUID format)
  - Single value: `?assigneeId=uuid1`
  - Multiple values: `?assigneeId=uuid1,uuid2,uuid3`
- `farmId` (string, optional): Filter by farm ID. **Supports multiple values** (UUID format)
- `plotId` (string, optional): Filter by plot ID. **Supports multiple values** (UUID format)
- `categoryId` (string, optional): Filter by category ID. **Supports multiple values** (UUID format)
- `cultivationId` (string, optional): Filter by cultivation ID. **Supports multiple values** (UUID format)
- `cropId` (string, optional): Filter by crop ID. **Supports multiple values** (UUID format)
- `cropPlanId` (string, optional): Filter by crop plan ID. **Supports multiple values** (UUID format)

**Date range filters** (ISO 8601; each is independent of timeline context):
- `createdFrom` / `createdTo`: Filter by task creation date range
- `assignedFrom` / `assignedTo`: Filter by assignment date range
- `scheduledFrom` / `scheduledTo`: Filter by scheduled date range
- `completedFrom` / `completedTo`: Filter by completion date range
- `cancelledFrom` / `cancelledTo`: Filter by cancellation date range

**Pagination and sort**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")
- `sort` (string, optional): Field to sort by (e.g. `createdAt`, `scheduledDate`, `status`, `category.categoryName`, `farm.farmName`, `assignee.firstName`)
- `order` (string, optional): Sort order - `ASC` or `DESC`

**Example Queries**:
```bash
# Timeline context: tasks active during a week (then apply other filters on top)
GET /tasks?timelineContextFrom=2024-03-01&timelineContextTo=2024-03-07

# Timeline + status + farm
GET /tasks?timelineContextFrom=2025-02-01&timelineContextTo=2025-02-28&status=completed&farmId=farm-uuid

# Single values (backward compatible)
GET /tasks?status=todo&farmId=farm-uuid

# Multiple statuses
GET /tasks?status=todo,in_progress,on_hold

# Multiple farms
GET /tasks?farmId=farm1,farm2,farm3

# Time range only
GET /tasks?createdFrom=2025-12-01T00:00:00Z&createdTo=2025-12-31T23:59:59Z

# Completed/cancelled date range
GET /tasks?completedFrom=2026-01-01&completedTo=2026-02-28

# Combined: Multiple values + time range
GET /tasks?status=completed&farmId=farm1,farm2&createdFrom=2025-11-01T00:00:00Z&createdTo=2025-11-30T23:59:59Z&page=1&limit=50
```

**Response** (200 OK): Paginated list of tasks
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Tasks retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "taskTitle": "string",
      "taskDescription": "string | null",
      "mode": "draft | published",
      "status": "todo | in_progress | on_hold | in_review | completed | cancelled",
      "priority": "low | medium | high | urgent",
      "dueDate": "ISO 8601 string | null",
      "completedAt": "ISO 8601 string | null",
      "metadata": "object | null",
      "attachments": "object | null",
      "assignedAt": "ISO 8601 string | null",
      "scheduledDate": "ISO 8601 string | null",
      "remarks": "string | null",
      "createdAt": "ISO 8601 string",
      "updatedAt": "ISO 8601 string",
      "deletedAt": "ISO 8601 string | null",
      "category": { "id": "uuid", "categoryName": "string", "description": "string | null" },
      "createdBy": { "id": "uuid", "username": "string", "email": "string", "firstName": "string | null", "lastName": "string | null" },
      "assignee": { "id": "uuid", "username": "string", "email": "string" } | null,
      "farm": { "id": "uuid", "farmName": "string" } | null,
      "plot": { "id": "uuid", "plotCode": "string", "plotName": "string | null" } | null,
      "cropPlan": { "id": "uuid", "planName": "string" } | null,
      "cultivation": { "id": "uuid", "stage": "string | null" } | null,
      "crop": { "id": "uuid", "cropName": "string" } | null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "timestamp": "2025-12-12T10:30:00.000Z",
  "path": "/tasks"
}
```

---

### GET /tasks/metrics
**Description**: Aggregate counts for tasks (same filters as GET /tasks). Use for dashboards/rubrics without loading task list.

**Query Parameters**: Same as **GET /tasks** (timeline context, status, priority, assigneeId, farmId, plotId, categoryId, date ranges, etc.). No pagination (`page`/`limit`/`sort`/`order`).

**Response** (200 OK): `data` contains:
- **overview**: `totalTasks`, `pendingTasks` (todo + on_hold), `statusBreakdown` (todo, in_progress, on_hold, in_review, completed, cancelled).
- **timeRangeMetrics** (only when both `timelineContextFrom` and `timelineContextTo` are provided): `tasksStarted`, `tasksCompleted`, `tasksCancelled` — counts of tasks whose startedAt/completedAt/cancelledAt fall within the window.

**Example**:
```bash
GET /tasks/metrics?timelineContextFrom=2024-01-01&timelineContextTo=2025-12-31&status=completed
```

---

### GET /tasks/my-tasks/metrics
**Description**: Same as GET /tasks/metrics but restricted to tasks assigned to the current user. Same query parameters as GET /tasks/my-tasks (no assigneeId).

**Response** (200 OK): Same structure as GET /tasks/metrics (`overview`, optional `timeRangeMetrics`).

**Example**:
```bash
GET /tasks/my-tasks/metrics?timelineContextFrom=2024-01-01&timelineContextTo=2025-12-31
```

---

### GET /tasks/my-tasks
**Description**: Get tasks assigned to the current authenticated user. Supports **timeline context** and the same filters as GET /tasks (multiple values per filter, date ranges). All filters apply on top of the timeline context.

**Query Parameters**: Same as **GET /tasks** except `assigneeId` is not available (results are always restricted to the current user's assigned tasks).

- **Timeline context**: `timelineContextFrom`, `timelineContextTo` (ISO 8601)
- **Filters**: `status`, `priority`, `farmId`, `plotId`, `categoryId`, `cultivationId`, `cropId`, `cropPlanId` (each supports multiple comma-separated values)
- **Date ranges**: `createdFrom`/`createdTo`, `assignedFrom`/`assignedTo`, `scheduledFrom`/`scheduledTo`, `completedFrom`/`completedTo`, `cancelledFrom`/`cancelledTo` (ISO 8601)
- **Pagination and sort**: `page`, `limit`, `sort`, `order`

**Example Queries**:
```bash
# My tasks active in a date range
GET /tasks/my-tasks?timelineContextFrom=2025-02-01&timelineContextTo=2025-02-28

# My tasks with multiple statuses
GET /tasks/my-tasks?status=todo,in_progress

# My tasks from multiple farms in date range
GET /tasks/my-tasks?farmId=farm1,farm2&createdFrom=2025-12-01T00:00:00Z

# My tasks: timeline + status + priority
GET /tasks/my-tasks?timelineContextFrom=2026-01-01&timelineContextTo=2026-02-28&status=todo&priority=high,urgent
```

**Response** (200 OK): Paginated list of tasks (same standardized structure as GET /tasks with success, statusCode, message, data array, meta object containing pagination info, timestamp, and path)

---

### GET /tasks/:id
**Description**: Get task by ID with all populated relations

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Response** (200 OK): Task object with all populated relations (same structure as POST /tasks response)

**Errors**:
- 404: Task with ID not found

---

### PATCH /tasks/:id
**Description**: Update task. Only provided fields will be updated.

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Body** (all optional):
- `taskTitle` (string, optional): Task title
- `taskDescription` (string, optional): Task description
- `mode` (string, optional): Task mode enum - 'draft' or 'published'
- `status` (string, optional): Task status enum - 'todo', 'in_progress', 'on_hold', 'in_review', 'completed', or 'cancelled'
- `priority` (string, optional): Task priority enum - 'low', 'medium', 'high', or 'urgent'
- `assigneeId` (string, optional): User ID to assign task to (UUID format)
- `dueDate` (string, optional): Due date (ISO 8601 format)
- `scheduledDate` (string, optional): Scheduled date (ISO 8601 format)
- `cultivationId` (string, optional): Associated cultivation ID (UUID format)
- `assignedAt` (string, optional): Assignment date (ISO 8601 format)
- `remarks` (string, optional): Additional remarks
- `metadata` (object, optional): Additional metadata as JSON object
- `attachments` (object, optional): Task attachments as JSON object

**Note**: The following fields from the create endpoint CANNOT be updated via PATCH: `categoryId`, `farmId`, `plotId`, `cropPlanId`, `cropId`

**Response** (200 OK): Updated task object with all populated relations (same structure as POST /tasks response)

**Errors**:
- 404: Task with ID not found
- 404: User with ID not found (for assigneeId)
- 404: Cultivation with ID not found

---

### GET /tasks/:id/activities
**Description**: Get all activities associated with a specific task

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of activities
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Activities retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "activityType": "string",
      "description": "string | null",
      "attachments": [
        {
          "id": "uuid",
          "fileUrl": "string",
          "fileKey": "string | null",
          "fileType": "Image | Video | Document | Audio | Other",
          "createdAt": "ISO 8601 string",
          "updatedAt": "ISO 8601 string",
          "uploadedBy": {
            "id": "uuid",
            "username": "string",
            "email": "string"
          } | null
        }
      ],
      "geoLocation": { "type": "Point", "coordinates": [number, number] } | null,
      "labourCount": "number | null",
      "labourHours": "number | null",
      "inputUsage": "object | null",
      "machineryUsage": "object | null",
      "startedAt": "ISO 8601 string | null",
      "endedAt": "ISO 8601 string | null",
      "status": "string | null",
      "createdAt": "ISO 8601 string",
      "updatedAt": "ISO 8601 string",
      "task": { "id": "uuid", "taskTitle": "string", "category": { "id": "uuid", "categoryName": "string" } },
      "farm": { "id": "uuid", "farmName": "string" } | null,
      "plot": { "id": "uuid", "plotCode": "string" } | null,
      "cropPlan": { "id": "uuid", "planName": "string" } | null,
      "cultivation": { "id": "uuid", "stage": "string | null" } | null,
      "executor": { "id": "uuid", "username": "string", "email": "string" } | null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "timestamp": "2025-12-12T10:30:00.000Z",
  "path": "/tasks/:id/activities"
}
```

**Errors**:
- 404: Task with ID not found

---

### DELETE /tasks/:id
**Description**: Delete task (soft delete)

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Errors**:
- 404: Task with ID not found

---

### POST /tasks/:id/start
**Description**: Start a task - transitions from TODO to IN_PROGRESS status. Auto-sets `startedAt` timestamp and logs change to changelog.

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Response** (200 OK): Updated task object with all populated relations
```json
{
  "id": "uuid",
  "taskTitle": "string",
  "status": "in_progress",
  "startedAt": "ISO 8601 string",
  "completedAt": "ISO 8601 string | null",
  "cancelledAt": "ISO 8601 string | null",
  "cancellationReason": "string | null",
  ...
}
```

**Errors**:
- **400 Bad Request**: Cannot start task. Task must be in TODO status. Current status: {status}
- **404 Not Found**: Task with ID not found
- **401 Unauthorized**: Invalid or missing access token

**Status Transition**:
- **Valid**: `TODO` → `IN_PROGRESS`
- **Invalid**: Any other status (returns 400)

---

### POST /tasks/:id/complete
**Description**: Complete a task - transitions from IN_PROGRESS to COMPLETED status. Auto-sets `completedAt` timestamp and logs change to changelog.

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Response** (200 OK): Updated task object with all populated relations
```json
{
  "id": "uuid",
  "taskTitle": "string",
  "status": "completed",
  "startedAt": "ISO 8601 string | null",
  "completedAt": "ISO 8601 string",
  "cancelledAt": "ISO 8601 string | null",
  "cancellationReason": "string | null",
  ...
}
```

**Errors**:
- **400 Bad Request**: Cannot complete task. Task must be in IN_PROGRESS status. Current status: {status}
- **404 Not Found**: Task with ID not found
- **401 Unauthorized**: Invalid or missing access token

**Status Transition**:
- **Valid**: `IN_PROGRESS` → `COMPLETED`
- **Invalid**: Any other status (returns 400)

---

### POST /tasks/:id/cancel
**Description**: Cancel a task - transitions from TODO or IN_PROGRESS to CANCELLED status. Auto-sets `cancelledAt` timestamp, optional `cancellationReason`, and logs change to changelog.

**Path Parameters**:
- `id` (string, required): Task ID (UUID format)

**Body** (optional):
- `cancellationReason` (string, optional): Reason for cancelling the task (max 500 characters)
  - Example: "Weather conditions not suitable"

**Request Example**:
```json
{
  "cancellationReason": "Weather conditions not suitable for irrigation"
}
```

**Response** (200 OK): Updated task object with all populated relations
```json
{
  "id": "uuid",
  "taskTitle": "string",
  "status": "cancelled",
  "startedAt": "ISO 8601 string | null",
  "completedAt": "ISO 8601 string | null",
  "cancelledAt": "ISO 8601 string",
  "cancellationReason": "string | null",
  ...
}
```

**Errors**:
- **400 Bad Request**: Cannot cancel task. Task must be in TODO or IN_PROGRESS status. Current status: {status}
- **404 Not Found**: Task with ID not found
- **401 Unauthorized**: Invalid or missing access token

**Status Transitions**:
- **Valid**: `TODO` → `CANCELLED` or `IN_PROGRESS` → `CANCELLED`
- **Invalid**: Any other status (returns 400)

**Notes**:
- The `cancellationReason` field is optional but recommended for audit purposes
- All status transitions are logged to the changelog with user information

---

### POST /tasks/upload-csv
**Description**: Bulk upload tasks via CSV file. Supports creating new tasks and updating existing tasks (based on farm + category + scheduled date). **Assigned date is not a CSV column**—it is set automatically when each task is created. The upload is processed asynchronously in batches.

**Headers** (required):
- `Authorization` (string, required): Bearer token
- `Content-Type` (string, required): multipart/form-data

**Body** (multipart/form-data):
- `file` (file, required): CSV file with task data
  - **Max file size**: 10MB
  - **Allowed MIME types**: `text/csv`, `application/vnd.ms-excel`
  - **Format**: See CSV structure below

**CSV File Structure**:

**Required Columns** (case-insensitive):
| Column Name | Type | Description | Example |
|-------------|------|-------------|---------|
| Farm | string | Farm name (must exist in database) | Kavita |
| Task Category | string | Task category name (must exist in database) | Irrigation |
| Assignee | string | User's username (must exist in database) | 25010 |
| Scheduled Date | string | Date in YYYY-MM-DD or MM/DD/YYYY format | 2024-01-16 |

**Note**: Assigned date is **not** a CSV column. It is set automatically when each task is created.

**Optional Columns** (case-insensitive):
| Column Name | Type | Description | Default | Example |
|-------------|------|-------------|---------|---------|
| Crop | string | Crop name (must exist if provided) | null | Tomato |
| Plot | string | Plot name (must exist if provided) | null | A1 |
| Due Date | string | Date in YYYY-MM-DD or MM/DD/YYYY format | null | 2024-01-20 |
| Instructions | string | Task description/instructions | null | Water all sections thoroughly |
| Remarks | string | Additional notes | null | Check soil moisture first |
| Priority | string | One of: low, medium, high, urgent (case-insensitive) | medium | high |

**CSV Example**:
```csv
Farm,Task Category,Crop,Plot,Assignee,Scheduled Date,Due Date,Instructions,Remarks,Priority
Kavita,Irrigation,Tomato,A1,25010,2024-01-16,2024-01-20,Water all sections,Morning only,high
Sarai 1,Weeding,Wheat,B2,25004,2024-01-17,2024-01-18,Remove weeds from field B,,medium
Gattani,Fertilization,,,23006,2024-01-18,2024-01-25,Apply NPK fertilizer,Use protective gear,urgent
```

**Validation Rules**:
1. **File Validation**:
   - File must be present
   - File type must be CSV
   - File size must not exceed 10MB
   - All required columns must be present (case-insensitive matching)

2. **Format Validation** (per row):
   - Required fields must not be empty
   - Dates must be valid (YYYY-MM-DD or MM/DD/YYYY format)
   - Priority must be one of: low, medium, high, urgent (if provided)
   - **Note**: Past dates are allowed for historical task tracking

3. **Entity Validation** (per row):
   - Farm name must exist in database (case-insensitive)
   - Task Category name must exist in database (case-insensitive)
   - Assignee username must exist in database (case-insensitive)
   - Crop name must exist in database (if provided, case-insensitive)
   - Plot name must exist in database (if provided, case-insensitive)

4. **Duplicate Handling**:
   - If a task exists with the same farm + category + scheduled date:
     - **Updates** the existing task with new data
     - Logs the update to changelog
   - Otherwise:
     - **Creates** a new task (assigned date is set automatically at creation time)

**Processing Flow**:
1. File uploaded and validated
2. CSV parsed and format validated
3. Entities validated (farms, users, categories, crops)
4. Valid records split into batches of 100
5. Batches queued for async processing
6. Upload ID returned immediately
7. Progress tracked in Redis (1-hour expiration)
8. Original CSV stored in S3 for audit trail

**Response** (200 OK):
```json
{
  "success": true,
  "statusCode": 200,
  "message": "CSV upload is being processed",
  "data": {
    "uploadId": "uuid",
    "message": "CSV upload is being processed",
    "totalRecords": 250,
    "validationErrors": [
      {
        "row": 5,
        "errors": ["Farm 'NonExistent Farm' does not exist"]
      },
      {
        "row": 12,
        "errors": [
          "User 'invalid_user' does not exist",
          "Invalid Scheduled Date format"
        ]
      }
    ],
    "s3Key": "task-uploads/john_doe/2024-12-17T10-30-00-000Z/tasks.csv"
  },
  "timestamp": "2024-12-17T10:30:00.000Z",
  "path": "/tasks/upload-csv"
}
```

**Response Fields**:
- `uploadId` (string): Unique identifier for this upload (use to track progress)
- `message` (string): Status message
- `totalRecords` (number): Number of valid records being processed
- `validationErrors` (array): List of validation errors with row numbers
  - `row` (number): Row number in CSV (1-indexed, including header)
  - `errors` (string[]): Array of error messages for this row
- `s3Key` (string | null): S3 key where original CSV is stored (null if S3 upload failed)

**Errors**:
- **400 Bad Request**: 
  - `ERR_1001` - CSV file is required
  - `ERR_1001` - Only CSV files are allowed
  - `ERR_1001` - Missing required columns: [column names]
  - `ERR_1001` - CSV file is empty
- **413 Payload Too Large**: File size exceeds 10MB
- **401 Unauthorized**: Invalid or missing access token

**Notes**:
- Upload is processed asynchronously - use the `uploadId` to track progress
- Validation errors are returned immediately but don't block processing of valid rows
- Rows with validation errors are skipped, valid rows are processed
- S3 upload failure doesn't block CSV processing (for audit only)
- All creates/updates are logged to changelog for audit trail

---

### GET /tasks/upload-status/:uploadId
**Description**: Get the status of a CSV upload by upload ID. Status is available for 1 hour after upload completion.

**Path Parameters**:
- `uploadId` (string, required): Upload ID returned from POST /tasks/upload-csv (UUID format)

**Response** (200 OK):
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Upload status retrieved successfully",
  "data": {
    "uploadId": "uuid",
    "progress": 75,
    "totalRecords": 250,
    "processedRecords": 187,
    "errors": [
      {
        "row": 45,
        "errors": ["Farm 'Test Farm' does not exist"]
      },
      {
        "row": 89,
        "errors": ["User 'old_user' does not exist"]
      }
    ],
    "status": "processing",
    "fileName": "tasks_january_2024.csv",
    "userId": "user-uuid"
  },
  "timestamp": "2024-12-17T10:35:00.000Z",
  "path": "/tasks/upload-status/:uploadId"
}
```

**Response Fields**:
- `uploadId` (string): Upload identifier
- `progress` (number): Progress percentage (0-100)
- `totalRecords` (number): Total number of records to process
- `processedRecords` (number): Number of records processed so far
- `errors` (array): Errors encountered during processing
  - `row` (number): Row number in CSV
  - `errors` (string[]): Error messages for this row
- `status` (string): Upload status
  - `processing` - Upload is being processed
  - `completed` - Upload completed successfully
  - `failed` - Upload failed (all records failed)
- `fileName` (string, optional): Original CSV filename
- `userId` (string, optional): User ID who initiated the upload

**Status Lifecycle**:
```
processing (0-99%) → completed (100%)
```

**Polling Recommendations**:
- Poll every 2-5 seconds during processing
- Stop polling when status is `completed` or `failed`
- Status expires after 1 hour (returns 400 error)

**Errors**:
- **400 Bad Request**: 
  - `ERR_1001` - Upload not found or expired (status older than 1 hour)
- **400 Bad Request**: Invalid UUID format for uploadId
- **401 Unauthorized**: Invalid or missing access token

---

## Activity Management APIs

### POST /activities
**Description**: Create new activity

**Body**:
- `activityType` (string, required): Type of activity
- `taskId` (string, optional): Associated task ID (UUID format)
- `farmId` (string, optional): Associated farm ID (UUID format)
- `plotId` (string, optional): Associated plot ID (UUID format)
- `cropPlanId` (string, optional): Associated crop plan ID (UUID format)
- `cultivationId` (string, optional): Associated cultivation ID (UUID format)
- `executorId` (string, optional): User ID who executed the activity (UUID format)
- `description` (string, optional): Activity description
- `geoLocation` (object, optional): GeoJSON Point object with structure: `{ "type": "Point", "coordinates": [longitude, latitude] }`
- `labourCount` (number, optional): Number of labourers (integer)
- `labourHours` (number, optional): Total labour hours (float)
- `inputUsage` (object, optional): Input usage record as JSON object
- `machineryUsage` (object, optional): Machinery usage record as JSON object
- `startedAt` (string, optional): Activity start time (ISO 8601 format)
- `endedAt` (string, optional): Activity end time (ISO 8601 format)
- `status` (string, optional): Activity status

**Response** (201 Created): Activity object with populated relations
```json
{
  "id": "uuid",
  "activityType": "string",
  "description": "string | null",
  "attachments": [
    {
      "id": "uuid",
      "fileUrl": "string",
      "fileKey": "string | null",
      "fileType": "Image | Video | Document | Audio | Other",
      "createdAt": "ISO 8601 string",
      "updatedAt": "ISO 8601 string",
      "uploadedById": "uuid | null",
      "uploadedBy": {
        "id": "uuid",
        "username": "string",
        "email": "string",
        "firstName": "string | null",
        "lastName": "string | null"
      } | null
    }
  ],
  "geoLocation": {
    "type": "Point",
    "coordinates": [number, number]
  } | null,
  "labourCount": "number | null",
  "labourHours": "number | null",
  "inputUsage": "object | null",
  "machineryUsage": "object | null",
  "startedAt": "ISO 8601 string | null",
  "endedAt": "ISO 8601 string | null",
  "status": "string | null",
  "createdAt": "ISO 8601 string",
  "updatedAt": "ISO 8601 string",
  "deletedAt": "ISO 8601 string | null",
  "task": {
    "id": "uuid",
    "taskTitle": "string",
    "status": "todo | in_progress | on_hold | in_review | completed | cancelled",
    "category": {
      "id": "uuid",
      "categoryName": "string"
    }
  } | null,
  "farm": {
    "id": "uuid",
    "farmName": "string",
    "locationAddress": "string | null",
    "area": "number | null",
    "areaUnit": "string | null"
  } | null,
  "plot": {
    "id": "uuid",
    "plotCode": "string",
    "plotName": "string | null",
    "area": "number | null",
    "cultivatedArea": "number | null",
    "areaUnit": "string | null"
  } | null,
  "cropPlan": {
    "id": "uuid",
    "planName": "string",
    "planType": "Simulation | Trial | Actual",
    "status": "planned | in_progress | completed | cancelled"
  } | null,
  "cultivation": {
    "id": "uuid",
    "stage": "sowing | germination | vegetative | flowering | fruiting | maturation | harvesting | post_harvest | null",
    "startDate": "ISO 8601 string | null",
    "endDate": "ISO 8601 string | null"
  } | null,
  "executor": {
    "id": "uuid",
    "username": "string",
    "email": "string",
    "firstName": "string | null",
    "lastName": "string | null",
    "status": "active | inactive | suspended"
  } | null
}
```

**Errors**:
- 404: Task with ID not found
- 404: Farm with ID not found
- 404: Plot with ID not found
- 404: Crop Plan with ID not found
- 404: Cultivation with ID not found
- 404: User with ID not found (for executorId)

---

### GET /activities
**Description**: Get all activities with filtering and pagination. Supports multiple values per filter parameter and time range filtering.

**Query Parameters** (all optional):
- `taskId` (string, optional): Filter by task ID. **Supports multiple values** (comma-separated, UUID format)
  - Single value: `?taskId=uuid1`
  - Multiple values: `?taskId=uuid1,uuid2,uuid3`
- `farmId` (string, optional): Filter by farm ID. **Supports multiple values** (comma-separated, UUID format)
  - Single value: `?farmId=uuid1`
  - Multiple values: `?farmId=uuid1,uuid2,uuid3`
- `plotId` (string, optional): Filter by plot ID. **Supports multiple values** (comma-separated, UUID format)
  - Single value: `?plotId=uuid1`
  - Multiple values: `?plotId=uuid1,uuid2`
- `cropPlanId` (string, optional): Filter by crop plan ID. **Supports multiple values** (comma-separated, UUID format)
  - Single value: `?cropPlanId=uuid1`
  - Multiple values: `?cropPlanId=uuid1,uuid2`
- `cultivationId` (string, optional): Filter by cultivation ID. **Supports multiple values** (comma-separated, UUID format)
  - Single value: `?cultivationId=uuid1`
  - Multiple values: `?cultivationId=uuid1,uuid2`
- `executorId` (string, optional): Filter by executor user ID. **Supports multiple values** (comma-separated, UUID format)
  - Single value: `?executorId=uuid1`
  - Multiple values: `?executorId=uuid1,uuid2,uuid3`
- `createdFrom` (string, optional): Filter activities created on or after this date (ISO 8601 format)
  - Example: `?createdFrom=2025-12-01T00:00:00Z`
- `createdTo` (string, optional): Filter activities created on or before this date (ISO 8601 format)
  - Example: `?createdTo=2025-12-31T23:59:59Z`
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Example Queries**:
```bash
# Single values (backward compatible)
GET /activities?farmId=farm-uuid&executorId=user-uuid

# Multiple executors
GET /activities?executorId=user1,user2,user3

# Multiple farms
GET /activities?farmId=farm1,farm2

# Time range only
GET /activities?createdFrom=2025-12-01T00:00:00Z&createdTo=2025-12-31T23:59:59Z

# Combined: Multiple values + time range
GET /activities?farmId=farm1,farm2&executorId=user1&createdFrom=2025-12-01T00:00:00Z&createdTo=2025-12-12T23:59:59Z&page=1&limit=100
```

**Response** (200 OK): Paginated list of activities
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Activities retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "activityType": "string",
      "description": "string | null",
      "attachments": [
        {
          "id": "uuid",
          "fileUrl": "string",
          "fileKey": "string | null",
          "fileType": "Image | Video | Document | Audio | Other",
          "createdAt": "ISO 8601 string",
          "updatedAt": "ISO 8601 string",
          "uploadedBy": {
            "id": "uuid",
            "username": "string",
            "email": "string"
          } | null
        }
      ],
      "geoLocation": { "type": "Point", "coordinates": [number, number] } | null,
      "labourCount": "number | null",
      "labourHours": "number | null",
      "inputUsage": "object | null",
      "machineryUsage": "object | null",
      "startedAt": "ISO 8601 string | null",
      "endedAt": "ISO 8601 string | null",
      "status": "string | null",
      "createdAt": "ISO 8601 string",
      "updatedAt": "ISO 8601 string",
      "task": { "id": "uuid", "taskTitle": "string" } | null,
      "farm": { "id": "uuid", "farmName": "string" } | null,
      "plot": { "id": "uuid", "plotCode": "string", "plotName": "string | null" } | null,
      "cropPlan": { "id": "uuid", "planName": "string" } | null,
      "cultivation": { "id": "uuid", "stage": "string | null" } | null,
      "executor": { "id": "uuid", "username": "string", "email": "string" } | null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "timestamp": "2025-12-12T10:30:00.000Z",
  "path": "/activities"
}
```

---

### GET /activities/:id
**Description**: Get activity by ID with all populated relations

**Path Parameters**:
- `id` (string, required): Activity ID (UUID format)

**Response** (200 OK): Activity object with all populated relations (same structure as POST /activities response)

**Errors**:
- 404: Activity with ID not found

---

### PATCH /activities/:id
**Description**: Update activity. Only provided fields will be updated.

**Path Parameters**:
- `id` (string, required): Activity ID (UUID format)

**Body** (all optional):
- `taskId` (string, optional): Associated task ID (UUID format) - can be set to null to remove task association
- `activityType` (string, optional): Type of activity
- `farmId` (string, optional): Associated farm ID (UUID format)
- `plotId` (string, optional): Associated plot ID (UUID format)
- `cropPlanId` (string, optional): Associated crop plan ID (UUID format)
- `cultivationId` (string, optional): Associated cultivation ID (UUID format)
- `executorId` (string, optional): User ID who executed the activity (UUID format)
- `description` (string, optional): Activity description
- `geoLocation` (object, optional): GeoJSON Point object with structure: `{ "type": "Point", "coordinates": [longitude, latitude] }`
- `labourCount` (number, optional): Number of labourers (integer)
- `labourHours` (number, optional): Total labour hours (float)
- `inputUsage` (object, optional): Input usage record as JSON object
- `machineryUsage` (object, optional): Machinery usage record as JSON object
- `startedAt` (string, optional): Activity start time (ISO 8601 format)
- `endedAt` (string, optional): Activity end time (ISO 8601 format)

**Note**: The `status` field from the create endpoint is NOT available in the update endpoint.

**Response** (200 OK): Updated activity object with all populated relations (same structure as POST /activities response)

**Errors**:
- 404: Activity with ID not found
- 404: Task with ID not found
- 404: Farm with ID not found
- 404: Plot with ID not found
- 404: Crop Plan with ID not found
- 404: Cultivation with ID not found
- 404: User with ID not found (for executorId)

---

### DELETE /activities/:id
**Description**: Delete activity (soft delete)

**Path Parameters**:
- `id` (string, required): Activity ID (UUID format)

**Response**: 204 No Content

**Errors**:
- 404: Activity with ID not found

---

### POST /activities/:id/attachments
**Description**: Add a file attachment to an activity. Frontend can use either direct upload or presigned URL to upload files to S3, then provide the file URL and metadata via this endpoint.

**Path Parameters**:
- `id` (string, required): Activity ID (UUID format)

**Body** (required):
- `fileUrl` (string, required): File URL (S3 URL or any valid URL)
  - Example: "https://s3.amazonaws.com/bucket/activity-attachments/uuid.jpg"
- `fileType` (string, required): File type enum - 'Image', 'Video', 'Document', 'Audio', or 'Other'
- `fileKey` (string, optional): S3 file key for file management (e.g., "activity-attachments/uuid.jpg")
  - Required if you want automatic S3 cleanup on deletion

**Request Example**:
```json
{
  "fileUrl": "https://s3.amazonaws.com/my-bucket/activity-attachments/abc123.jpg",
  "fileType": "Image",
  "fileKey": "activity-attachments/abc123.jpg"
}
```

**Response** (201 Created): Created attachment object
```json
{
  "id": "uuid",
  "fileUrl": "string",
  "fileKey": "string | null",
  "fileType": "Image | Video | Document | Audio | Other",
  "createdAt": "ISO 8601 string",
  "updatedAt": "ISO 8601 string",
  "activity": {
    "id": "uuid",
    "activityType": "string"
  },
  "uploadedBy": {
    "id": "uuid",
    "username": "string",
    "email": "string"
  } | null
}
```

**Errors**:
- **404 Not Found**: Activity with ID not found
- **400 Bad Request**: Validation error (missing required fields, invalid file type)
- **401 Unauthorized**: Invalid or missing access token

**File Types**:
| Type | Description | Examples |
|------|-------------|----------|
| `Image` | Image files | JPG, PNG, GIF, WebP |
| `Video` | Video files | MP4, MOV, WebM |
| `Document` | Document files | PDF, DOC, DOCX, XLS, XLSX, TXT, CSV |
| `Audio` | Audio files | MP3, WAV, OGG |
| `Other` | Other file types | Any other file |

**Upload Flow**:
1. Frontend requests presigned URL from `/upload/presigned-url` (if using presigned upload)
2. Frontend uploads file directly to S3 using presigned URL
3. Frontend calls this endpoint with the S3 URL, file type, and S3 key
4. Backend creates attachment record and associates with activity

---

### GET /activities/:id/attachments
**Description**: Retrieve all attachments for an activity

**Path Parameters**:
- `id` (string, required): Activity ID (UUID format)

**Response** (200 OK): Array of attachment objects
```json
[
  {
    "id": "uuid",
    "fileUrl": "string",
    "fileKey": "string | null",
    "fileType": "Image | Video | Document | Audio | Other",
    "createdAt": "ISO 8601 string",
    "updatedAt": "ISO 8601 string",
    "activity": {
      "id": "uuid",
      "activityType": "string"
    },
    "uploadedBy": {
      "id": "uuid",
      "username": "string",
      "email": "string"
    } | null
  }
]
```

**Errors**:
- **404 Not Found**: Activity with ID not found
- **401 Unauthorized**: Invalid or missing access token

**Notes**:
- Returns empty array if activity has no attachments
- Attachments are ordered by creation date (newest first)

---

### DELETE /activities/:id/attachments/:attachmentId
**Description**: Remove an attachment from an activity. Also attempts to delete the file from S3 if `fileKey` is present.

**Path Parameters**:
- `id` (string, required): Activity ID (UUID format)
- `attachmentId` (string, required): Attachment ID (UUID format)

**Response**: 200 OK (empty response)

**Errors**:
- **404 Not Found**: Attachment with ID not found
- **401 Unauthorized**: Invalid or missing access token

**S3 Cleanup Behavior**:
- If `fileKey` exists: Attempts to delete file from S3
  - S3 deletion failure is logged but doesn't fail the request
  - Database record is deleted regardless of S3 deletion result
- If `fileKey` is null: Only deletes database record (file remains at external URL)

**Notes**:
- Deletion is permanent (not soft delete)
- If S3 deletion fails, the file becomes orphaned in S3 but the database record is removed
- Consider implementing a cleanup job for orphaned S3 files

---

## Crop Plan Management APIs

### POST /crop-plans
**Description**: Create new crop plan

**Body** (required):
- `planName` (string, required): Crop plan name
- `farmId` (UUID, required): Farm ID
- `planType` (string, optional): Crop plan type enum ('simulation', 'trial', 'actual')
- `notes` (string, optional): Plan notes

**Response**: Created crop plan object

---

### GET /crop-plans
**Description**: Get all crop plans with optional farm filter

**Query Parameters**:
- `farmId` (UUID, optional): Filter by farm ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of crop plans

---

### GET /crop-plans/:id
**Description**: Get crop plan by ID


**Path Parameters**:
- `id` (UUID, required): Crop plan ID

**Response**: Crop plan object

---

### PATCH /crop-plans/:id
**Description**: Update crop plan

**Path Parameters**:
- `id` (UUID, required): Crop plan ID

**Body** (all optional):
- `planName` (string, optional)
- `farmId` (UUID, optional)
- `planType` (string, optional)
- `notes` (string, optional)

**Response**: Updated crop plan object

---

### DELETE /crop-plans/:id
**Description**: Delete crop plan

**Path Parameters**:
- `id` (UUID, required): Crop plan ID

**Response**: 204 No Content

---

## Cultivation Management APIs

### POST /cultivations
**Description**: Create new cultivation

**Body** (required):
- `cropPlanId` (UUID, required): Crop plan ID
- `cropVarietyId` (UUID, required): Crop variety ID
- `plotId` (UUID, required): Plot ID
- `startDate` (string, required): ISO 8601 date string
- `stage` (string, optional): Cultivation stage enum ('sowing', 'germination', 'vegetative', 'flowering', 'fruiting', 'maturation', 'harvesting', 'post_harvest')
- `endDate` (string, optional): ISO 8601 date string
- `notes` (string, optional): Cultivation notes

**Response**: Created cultivation object

---

### GET /cultivations
**Description**: Get all cultivations with filtering and pagination

**Query Parameters**:
- `cropPlanId` (UUID, optional): Filter by crop plan ID
- `plotId` (UUID, optional): Filter by plot ID
- `farmId` (UUID, optional): Filter by farm ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response**: Paginated list of cultivations

---

### GET /cultivations/:id
**Description**: Get cultivation by ID

**Path Parameters**:
- `id` (UUID, required): Cultivation ID

**Response**: Cultivation object

---

### PATCH /cultivations/:id
**Description**: Update cultivation

**Path Parameters**:
- `id` (UUID, required): Cultivation ID

**Body** (all optional):
- `cropPlanId` (UUID, optional)
- `cropVarietyId` (UUID, optional)
- `plotId` (UUID, optional)
- `startDate` (string, optional)
- `stage` (string, optional)
- `endDate` (string, optional)
- `notes` (string, optional)

**Response**: Updated cultivation object

---

### DELETE /cultivations/:id
**Description**: Delete cultivation

**Path Parameters**:
- `id` (UUID, required): Cultivation ID

**Response**: 204 No Content

---

## Equipment Management APIs

### POST /equipment
**Description**: Create new equipment

**Body** (required):
- `equipmentCode` (string, required): Unique equipment code
- `equipmentName` (string, required): Equipment name
- `equipmentCategory` (string, required): Equipment category enum (see Equipment Category enum below)
- `description` (string, optional): Equipment description
- `specifications` (object, optional): Equipment specifications as JSON object

**Response** (201 Created): Created equipment object

**Errors**:
- 400: Validation error
- 409: Equipment code already exists

---

### GET /equipment
**Description**: Get all equipment with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of equipment

---

### GET /equipment/:id
**Description**: Get equipment by ID

**Path Parameters**:
- `id` (UUID, required): Equipment ID

**Response** (200 OK): Equipment object

**Errors**:
- 404: Equipment not found

---

### PATCH /equipment/:id
**Description**: Update equipment

**Path Parameters**:
- `id` (UUID, required): Equipment ID

**Body** (all optional):
- `equipmentCode` (string, optional)
- `equipmentName` (string, optional)
- `equipmentCategory` (string, optional)
- `description` (string, optional)
- `specifications` (object, optional)

**Response** (200 OK): Updated equipment object

**Errors**:
- 404: Equipment not found
- 409: Equipment code already exists

---

### DELETE /equipment/:id
**Description**: Delete equipment (soft delete)

**Path Parameters**:
- `id` (UUID, required): Equipment ID

**Response**: 204 No Content

**Errors**:
- 404: Equipment not found

---

## Competency Management APIs

### POST /competencies
**Description**: Create new competency

**Body** (required):
- `competencyCode` (string, required): Unique competency code
- `competencyName` (string, required): Competency name
- `competencyLevel` (string, required): Competency level enum (see Competency Level enum below)
- `description` (string, optional): Competency description

**Response** (201 Created): Created competency object

**Errors**:
- 400: Validation error
- 409: Competency code already exists

---

### GET /competencies
**Description**: Get all competencies with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of competencies

---

### GET /competencies/:id
**Description**: Get competency by ID

**Path Parameters**:
- `id` (UUID, required): Competency ID

**Response** (200 OK): Competency object

**Errors**:
- 404: Competency not found

---

### PATCH /competencies/:id
**Description**: Update competency

**Path Parameters**:
- `id` (UUID, required): Competency ID

**Body** (all optional):
- `competencyCode` (string, optional)
- `competencyName` (string, optional)
- `competencyLevel` (string, optional)
- `description` (string, optional)

**Response** (200 OK): Updated competency object

**Errors**:
- 404: Competency not found
- 409: Competency code already exists

---

### DELETE /competencies/:id
**Description**: Delete competency (soft delete)

**Path Parameters**:
- `id` (UUID, required): Competency ID

**Response**: 204 No Content

**Errors**:
- 404: Competency not found

---

## Input Management APIs

### POST /inputs
**Description**: Create new input

**Body** (required):
- `inputCode` (string, required): Unique input code
- `inputName` (string, required): Input name
- `inputType` (string, required): Input type enum (see Input Type enum below)
- `defaultUom` (string, required): Default unit of measure enum (see UOM enum below)
- `referenceCostPerUnit` (number, optional): Reference cost per unit
- `description` (string, optional): Input description

**Response** (201 Created): Created input object

**Errors**:
- 400: Validation error
- 409: Input code already exists

---

### GET /inputs
**Description**: Get all inputs with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of inputs

---

### GET /inputs/:id
**Description**: Get input by ID

**Path Parameters**:
- `id` (UUID, required): Input ID

**Response** (200 OK): Input object

**Errors**:
- 404: Input not found

---

### PATCH /inputs/:id
**Description**: Update input

**Path Parameters**:
- `id` (UUID, required): Input ID

**Body** (all optional):
- `inputCode` (string, optional)
- `inputName` (string, optional)
- `inputType` (string, optional)
- `defaultUom` (string, optional)
- `referenceCostPerUnit` (number, optional)
- `description` (string, optional)

**Response** (200 OK): Updated input object

**Errors**:
- 404: Input not found
- 409: Input code already exists

---

### DELETE /inputs/:id
**Description**: Delete input (soft delete)

**Path Parameters**:
- `id` (UUID, required): Input ID

**Response**: 204 No Content

**Errors**:
- 404: Input not found

---

## Package of Practices (POP) Management APIs

### POST /pop
**Description**: Create new Package of Practice

**Body** (required):
- `popCode` (string, required): Unique POP code
- `popName` (string, required): POP name
- `cropId` (UUID, required): Crop ID
- `popType` (string, required): POP type enum (see POP Type enum below)
- `varietyId` (UUID, optional): Variety ID
- `version` (string, optional): Version (default: "1.0")
- `totalDurationDays` (number, optional): Total duration in days
- `description` (string, optional): POP description

**Response** (201 Created): Created POP object

**Errors**:
- 400: Validation error
- 404: Crop or Variety not found
- 409: POP code already exists

---

### GET /pop
**Description**: Get all POPs with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of POPs

---

### GET /pop/:id
**Description**: Get POP by ID

**Path Parameters**:
- `id` (UUID, required): POP ID

**Response** (200 OK): POP object

**Errors**:
- 404: POP not found

---

### PATCH /pop/:id
**Description**: Update POP

**Path Parameters**:
- `id` (UUID, required): POP ID

**Body** (all optional):
- `popCode` (string, optional)
- `popName` (string, optional)
- `cropId` (UUID, optional)
- `varietyId` (UUID, optional)
- `popType` (string, optional)
- `version` (string, optional)
- `totalDurationDays` (number, optional)
- `description` (string, optional)

**Response** (200 OK): Updated POP object

**Errors**:
- 404: POP not found
- 409: POP code already exists

---

### DELETE /pop/:id
**Description**: Delete POP (soft delete)

**Path Parameters**:
- `id` (UUID, required): POP ID

**Response**: 204 No Content

**Errors**:
- 404: POP not found

---

## POP Stage Management APIs

### POST /pop-stages
**Description**: Create new POP stage

**Body** (required):
- `popId` (UUID, required): POP ID
- `stageName` (string, required): Stage name
- `stageOrder` (number, required): Stage order
- `startDay` (number, optional): Start day
- `endDay` (number, optional): End day
- `description` (string, optional): Stage description
- `keyObjectives` (string, optional): Key objectives

**Response** (201 Created): Created POP stage object

**Errors**:
- 400: Validation error
- 404: POP not found

---

### GET /pop-stages
**Description**: Get all POP stages with pagination

**Query Parameters**:
- `popId` (UUID, optional): Filter by POP ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of POP stages

---

### GET /pop-stages/:id
**Description**: Get POP stage by ID

**Path Parameters**:
- `id` (UUID, required): POP Stage ID

**Response** (200 OK): POP stage object

**Errors**:
- 404: POP stage not found

---

### PATCH /pop-stages/:id
**Description**: Update POP stage

**Path Parameters**:
- `id` (UUID, required): POP Stage ID

**Body** (all optional):
- `popId` (UUID, optional)
- `stageName` (string, optional)
- `stageOrder` (number, optional)
- `startDay` (number, optional)
- `endDay` (number, optional)
- `description` (string, optional)
- `keyObjectives` (string, optional)

**Response** (200 OK): Updated POP stage object

**Errors**:
- 404: POP stage not found

---

### DELETE /pop-stages/:id
**Description**: Delete POP stage (soft delete)

**Path Parameters**:
- `id` (UUID, required): POP Stage ID

**Response**: 204 No Content

**Errors**:
- 404: POP stage not found

---

## POP Task Management APIs

### POST /pop-tasks
**Description**: Create new POP task

**Body** (required):
- `popId` (UUID, required): POP ID
- `stageId` (UUID, required): Stage ID
- `day` (number, required): Day number
- `taskName` (string, required): Task name
- `applicationMethod` (string, optional): Application method enum (see Application Method enum below)
- `remarks` (string, optional): Remarks
- `isMandatory` (boolean, optional): Is mandatory (default: true)

**Response** (201 Created): Created POP task object

**Errors**:
- 400: Validation error
- 404: POP or Stage not found

---

### GET /pop-tasks
**Description**: Get all POP tasks with pagination

**Query Parameters**:
- `popId` (UUID, optional): Filter by POP ID
- `stageId` (UUID, optional): Filter by Stage ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of POP tasks

---

### GET /pop-tasks/:id
**Description**: Get POP task by ID

**Path Parameters**:
- `id` (UUID, required): POP Task ID

**Response** (200 OK): POP task object

**Errors**:
- 404: POP task not found

---

### PATCH /pop-tasks/:id
**Description**: Update POP task

**Path Parameters**:
- `id` (UUID, required): POP Task ID

**Body** (all optional):
- `popId` (UUID, optional)
- `stageId` (UUID, optional)
- `day` (number, optional)
- `taskName` (string, optional)
- `applicationMethod` (string, optional)
- `remarks` (string, optional)
- `isMandatory` (boolean, optional)

**Response** (200 OK): Updated POP task object

**Errors**:
- 404: POP task not found

---

### DELETE /pop-tasks/:id
**Description**: Delete POP task (soft delete)

**Path Parameters**:
- `id` (UUID, required): POP Task ID

**Response**: 204 No Content

**Errors**:
- 404: POP task not found

---

## POP Task Input Management APIs

### POST /pop-task-inputs
**Description**: Link an input to a POP task

**Body** (required):
- `taskId` (UUID, required): Task ID
- `inputId` (UUID, required): Input ID
- `quantity` (number, required): Quantity (min: 0)
- `uom` (string, required): Unit of measure
- `notes` (string, optional): Notes

**Response** (201 Created): Created POP task input object

**Errors**:
- 400: Validation error
- 404: POP Task or Input not found

---

### GET /pop-task-inputs
**Description**: Get all POP task inputs with pagination

**Query Parameters**:
- `taskId` (UUID, optional): Filter by Task ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of POP task inputs

---

### GET /pop-task-inputs/:id
**Description**: Get POP task input by ID

**Path Parameters**:
- `id` (UUID, required): POP Task Input ID

**Response** (200 OK): POP task input object

**Errors**:
- 404: POP task input not found

---

### DELETE /pop-task-inputs/:id
**Description**: Delete POP task input (soft delete)

**Path Parameters**:
- `id` (UUID, required): POP Task Input ID

**Response**: 204 No Content

**Errors**:
- 404: POP task input not found

---

## POP Task Equipment Management APIs

### POST /pop-task-equipment
**Description**: Link equipment to a POP task

**Body** (required):
- `taskId` (UUID, required): Task ID
- `equipmentId` (UUID, required): Equipment ID
- `quantity` (number, optional): Quantity (min: 1, default: 1)
- `usageNotes` (string, optional): Usage notes

**Response** (201 Created): Created POP task equipment object

**Errors**:
- 400: Validation error
- 404: POP Task or Equipment not found

---

### GET /pop-task-equipment
**Description**: Get all POP task equipment with pagination

**Query Parameters**:
- `taskId` (UUID, optional): Filter by Task ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of POP task equipment

---

### GET /pop-task-equipment/:id
**Description**: Get POP task equipment by ID

**Path Parameters**:
- `id` (UUID, required): POP Task Equipment ID

**Response** (200 OK): POP task equipment object

**Errors**:
- 404: POP task equipment not found

---

### DELETE /pop-task-equipment/:id
**Description**: Delete POP task equipment (soft delete)

**Path Parameters**:
- `id` (UUID, required): POP Task Equipment ID

**Response**: 204 No Content

**Errors**:
- 404: POP task equipment not found

---

## POP Task SWI Management APIs

### POST /pop-task-swis
**Description**: Link a SWI to a POP task

**Body** (required):
- `taskId` (UUID, required): Task ID
- `swiCode` (string, required): SWI code
- `isPrimary` (boolean, optional): Is primary SWI (default: true)

**Response** (201 Created): Created POP task SWI object

**Errors**:
- 400: Validation error
- 404: POP Task not found

---

### GET /pop-task-swis
**Description**: Get all POP task SWIs with pagination

**Query Parameters**:
- `taskId` (UUID, optional): Filter by Task ID
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of POP task SWIs

---

### GET /pop-task-swis/:id
**Description**: Get POP task SWI by ID

**Path Parameters**:
- `id` (UUID, required): POP Task SWI ID

**Response** (200 OK): POP task SWI object

**Errors**:
- 404: POP task SWI not found

---

### DELETE /pop-task-swis/:id
**Description**: Delete POP task SWI (soft delete)

**Path Parameters**:
- `id` (UUID, required): POP Task SWI ID

**Response**: 204 No Content

**Errors**:
- 404: POP task SWI not found

---

## Standard Work Instructions (SWI) Management APIs

### POST /swi
**Description**: Create new Standard Work Instruction

**Body** (required):
- `swiCode` (string, required): Unique SWI code
- `title` (string, required): SWI title
- `shortDescription` (string, optional): Short description
- `version` (string, optional): Version (default: "1.0")
- `category` (string, optional): SWI category enum (see SWI Category enum below)
- `status` (string, optional): SWI status enum (see SWI Status enum below, default: "DRAFT")
- `personnelRequiredPerAcre` (number, optional): Personnel required per acre
- `estimatedTimePerAcre` (string, optional): Estimated time per acre (HH:MM:SS format)
- `prerequisiteSwis` (array, optional): Array of prerequisite SWI objects with `swiCode` and `title`
- `alternativeSwis` (array, optional): Array of alternative SWI objects with `swiCode` and `title`
- `equipmentRequired` (array, optional): Array of equipment objects with `equipmentCode`, `equipmentName`, and `quantity`
- `inputsRequired` (array, optional): Array of input objects with `inputCode`, `inputName`, `quantity`, and `uom`
- `consumablesRequired` (array, optional): Array of consumable objects with `name`, `quantity`, `uom`, and optional `description`
- `competenciesRequired` (array, optional): Array of competency objects with `competencyCode`, `competencyName`, and `competencyLevel`
- `steps` (array, optional): Array of step objects with:
  - `stepOrder` (number): Step order
  - `title` (string): Step title
  - `description` (string): Step description
  - `images` (array, optional): Array of image objects with `url`, `caption`, and `order`
  - `videos` (array, optional): Array of video objects with `url`, optional `thumbnail`, `duration`, and `caption`
- `operationalNotes` (string, optional): Operational notes
- `safetyWarnings` (string, optional): Safety warnings
- `videoUrl` (string, optional): Video URL
- `videoThumbnail` (string, optional): Video thumbnail URL

**Response** (201 Created): Created SWI object

**Errors**:
- 400: Validation error
- 409: SWI code already exists

---

### GET /swi
**Description**: Get all SWIs with pagination

**Query Parameters**:
- `page` (string, optional): Page number (default: "1")
- `limit` (string, optional): Items per page (default: "10")

**Response** (200 OK): Paginated list of SWIs

---

### GET /swi/:id
**Description**: Get SWI by ID

**Path Parameters**:
- `id` (UUID, required): SWI ID

**Response** (200 OK): SWI object

**Errors**:
- 404: SWI not found

---

### PATCH /swi/:id
**Description**: Update SWI

**Path Parameters**:
- `id` (UUID, required): SWI ID

**Body** (all optional): Same fields as POST /swi

**Response** (200 OK): Updated SWI object

**Errors**:
- 404: SWI not found
- 409: SWI code already exists

---

### DELETE /swi/:id
**Description**: Delete SWI (soft delete)

**Path Parameters**:
- `id` (UUID, required): SWI ID

**Response**: 204 No Content

**Errors**:
- 404: SWI not found

---

## Forecast APIs

### GET /forecasts/streams-by-entity
**Description**: Get forecast stream names for an entity

**Query Parameters** (required):
- `entityType` (string, required): Entity type (e.g., "farm", "plot")
- `entityId` (string, required): Entity ID (UUID)

**Response**: Array of stream names

---

### GET /forecasts/values
**Description**: Get forecast values for a stream and entity

**Query Parameters**:
- `streamName` (string, required): Snake_case stream name (e.g., "air_pressure_at_sea_level")
- `entityType` (string, required): Entity type
- `entityId` (string, required): Entity ID (UUID)
- `forecastFrom` (string, optional): ISO 8601 timestamp (defaults to now)
- `forecastTo` (string, optional): ISO 8601 timestamp (defaults to 7 days from now)
- `forecastedAt` (string, optional): ISO 8601 timestamp (use closest forecast run to this time)

**Response**: Array of forecast values

**Errors**:
- 404: Data stream not found with name
- 404: No forecast runs found for this data stream
- 404: No forecast run found
- 400: Invalid date format for forecastFrom or forecastTo
- 400: forecastFrom must be before forecastTo
- 400: Invalid date format for forecastedAt

---

### GET /forecasts/values/v2
**Description**: Get forecast values V2 with caching and dual-mode support. Supports two modes: **Entity mode** (uses database forecasts) or **Location mode** (uses yr.no API with smart database fallback). Returns structured response with metadata including cache status.

**Features**:
- **Dual-Mode Architecture**: Query by entity (farm/field) OR by coordinates
- **Smart Database Fallback**: Location queries automatically use database if coordinates match an entity (within 3 decimal precision)
- **Intelligent Caching**: Separate cache strategies for entity and location modes
- **Multiple Streams**: Query multiple data streams in a single request
- **Time Range Filtering**: Optional date range filtering

**Query Parameters**:

**Common Parameters** (required for all modes):
- `streamNames` (string[], required): Stream names in snake_case, comma-separated (e.g., "air_temperature,precipitation_amount")

**Entity Mode Parameters** (mutually exclusive with location mode):
- `entityType` (string, required for entity mode): Entity type (e.g., "FARM", "FIELD")
- `entityIds` (string[], required for entity mode): Entity UUIDs, comma-separated

**Location Mode Parameters** (mutually exclusive with entity mode):
- `latitude` (number, required for location mode): Latitude (-90 to 90)
- `longitude` (number, required for location mode): Longitude (-180 to 180)

**Optional Time Range Parameters** (work with both modes):
- `forecastFrom` (string, optional): Start timestamp (ISO 8601, defaults to now)
- `forecastTo` (string, optional): End timestamp (ISO 8601, defaults to 7 days from now)
- `forecastedAt` (string, optional): Use closest forecast run to this time (ISO 8601)

**Example Requests**:

**Entity Mode** (Database forecasts):
```
GET /forecasts/values/v2?streamNames=air_temperature,precipitation_amount&entityType=FARM&entityIds=b000e279-19cf-42bd-a54f-562f3a5e21a6
```

**Entity Mode with Time Range**:
```
GET /forecasts/values/v2?streamNames=air_temperature&entityType=FARM&entityIds=b000e279-19cf-42bd-a54f-562f3a5e21a6&forecastFrom=2026-01-28T00:00:00Z&forecastTo=2026-01-30T00:00:00Z
```

**Entity Mode with Multiple Entities**:
```
GET /forecasts/values/v2?streamNames=air_temperature&entityType=FARM&entityIds=b000e279-19cf-42bd-a54f-562f3a5e21a6,605f7a75-2f49-4209-a34c-049071b8df82
```

**Location Mode** (yr.no API with smart fallback):
```
GET /forecasts/values/v2?streamNames=air_temperature,precipitation_amount&latitude=24.602&longitude=73.961
```

**Location Mode with Time Range**:
```
GET /forecasts/values/v2?streamNames=air_temperature&latitude=25.123&longitude=74.456&forecastFrom=2026-01-28T00:00:00Z&forecastTo=2026-01-29T00:00:00Z
```

**Response Structure**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Data retrieved successfully",
  "data": {
    "data": [
      {
        "streamName": "air_temperature",
        "streamKey": "air_temperature",
        "unit": "°C",
        "dataType": "numeric",
        "entityType": "FARM",           // null for location mode (unless matched to entity)
        "entityId": "uuid",              // null for location mode (unless matched to entity)
        "latitude": 24.602,              // null for entity mode
        "longitude": 73.961,             // null for entity mode
        "values": [
          {
            "forecastedFor": "2026-01-28T00:00:00.000Z",
            "value": 15.5
          }
        ]
      }
    ],
    "metadata": {
      "totalStreams": 2,
      "totalEntities": 1,
      "totalCombinations": 2,
      "cached": false,
      "location": {                      // Only present in location mode
        "latitude": 24.602,
        "longitude": 73.961,
        "normalized": true
      },
      "timeRange": {
        "from": "2026-01-28T00:00:00Z",
        "to": "2026-02-04T00:00:00Z",
        "forecastedAt": "2026-01-27T12:00:00Z"
      },
      "cacheKey": "forecast:v2:..."    // Cache key used
    }
  },
  "timestamp": "2026-01-27T19:27:16.256Z",
  "path": "/forecasts/values/v2"
}
```

**Smart Database Fallback Behavior**:
When using location mode, the API automatically checks if any entity in the database has matching coordinates (within 3 decimal precision ~111m):
- **Match Found**: Transparently delegates to entity mode, uses database forecasts, returns `entityType` and `entityId` in response
- **No Match**: Fetches from yr.no API, returns `latitude` and `longitude` in response

**Coordinate Normalization**:
- All coordinates are normalized to 3 decimal places (~111m accuracy)
- Enables cache sharing for nearby requests
- Example: 24.67273 → 24.673

**Caching Strategy**:
- **Entity Mode**: 7-day TTL
- **Location Mode**: Uses yr.no response headers (Expires/Cache-Control), defaults to 1 hour
- Cache key includes normalized coordinates and stream names

**Errors**:
- **400 Bad Request** - `ERR_1001`: 
  - Cannot use both entity mode and location mode simultaneously
  - Must provide either entity parameters OR location parameters
  - Invalid latitude/longitude range
  - Invalid date format for time range parameters
  - forecastFrom must be before forecastTo
- **401 Unauthorized** - `ERR_2000`: Missing or invalid access token
- **404 Not Found**: 
  - Failed to fetch forecast data from yr.no for coordinates
  - No forecast data found for entity
- **500 Internal Server Error**: Database or yr.no API errors

**Notes**:
- Entity mode and location mode are mutually exclusive
- Location mode supports all yr.no available streams (air_temperature, precipitation_amount, wind_speed, etc.)
- Entity mode only returns streams that have forecast data in the database
- Coordinates are normalized to 3 decimal places for consistent caching
- Smart fallback ensures consistent data regardless of query mode for known locations

---

## Observation APIs

### GET /observations/streams-by-entity
**Description**: Get observation stream names for an entity

**Query Parameters** (required):
- `entityType` (string, required): Entity type
- `entityId` (string, required): Entity ID (UUID)

**Response**: Array of stream names

---

### GET /observations/values
**Description**: Get observation values with optional aggregation. Returns direct observation values if no aggregation is specified, or aggregated time-series data if aggregation types and interval are provided.

**Query Parameters**:
- `streamName` (string, required): Snake_case stream name
- `entityType` (string, required): Entity type
- `entityId` (string, required): Entity ID (UUID)
- `observedFrom` (string, required): ISO 8601 timestamp (e.g., "2025-10-31T10:30:00Z")
- `observedTo` (string, required): ISO 8601 timestamp (e.g., "2025-10-31T23:59:59Z")
- `aggregationTypes` (string, optional): Comma-separated aggregation types (e.g., "min,max,avg,sum"). **Note**: If provided, `interval` is also required. Valid types: `min`, `max`, `avg`, `sum`
- `interval` (string, optional): Time interval for aggregation. **Note**: If provided, `aggregationTypes` is also required. Supports shorthand (e.g., "1h", "5m", "1d") or full format (e.g., "1 hour", "30 minutes")
- `qualityFlag` (string, optional): Filter observations by quality flag. Returns only observations where `quality_flag <= qualityFlag`. Default: `0` (only observations with quality flag 0 or less). Accepts integer values.

**Response**: 
- **Without aggregation** (no `aggregationTypes` or `interval`): Array of direct observation values
  ```json
  [
    {
      "id": "uuid",
      "observedAt": "ISO 8601 string",
      "value": "number",
      "qualityFlag": "number"
    }
  ]
  ```
- **With aggregation** (both `aggregationTypes` and `interval` provided): Array of aggregated time buckets
  ```json
  [
    {
      "id": "uuid",
      "observedAt": "ISO 8601 string",
      "qualityFlag": "number",
      "min": "number | null",
      "max": "number | null",
      "avg": "number | null",
      "sum": "number | null"
    }
  ]
  ```

**Example Queries**:
```bash
# Get direct values (no aggregation)
GET /observations/values?streamName=temperature&entityType=Plot&entityId=uuid&observedFrom=2025-10-31T00:00:00Z&observedTo=2025-10-31T23:59:59Z

# Get direct values with quality flag filter (only quality flag <= 1)
GET /observations/values?streamName=temperature&entityType=Plot&entityId=uuid&observedFrom=2025-10-31T00:00:00Z&observedTo=2025-10-31T23:59:59Z&qualityFlag=1

# Get aggregated values (hourly averages)
GET /observations/values?streamName=temperature&entityType=Plot&entityId=uuid&observedFrom=2025-10-31T00:00:00Z&observedTo=2025-10-31T23:59:59Z&aggregationTypes=min,max,avg&interval=1h

# Get aggregated values with quality flag filter
GET /observations/values?streamName=temperature&entityType=Plot&entityId=uuid&observedFrom=2025-10-31T00:00:00Z&observedTo=2025-10-31T23:59:59Z&aggregationTypes=min,max,avg&interval=1h&qualityFlag=1
```

**Notes**:
- If `aggregationTypes` is provided, `interval` is required (and vice versa)
- If neither `aggregationTypes` nor `interval` is provided, direct observation values are returned
- `qualityFlag` filters observations where `quality_flag <= qualityFlag`. Default is `0` (only highest quality observations)
- Quality flag values: Lower numbers typically indicate higher quality (0 = best quality)

**Errors**:
- **400 Bad Request**: Invalid date format for `observedFrom` or `observedTo`
- **400 Bad Request**: `observedFrom` must be before `observedTo`
- **400 Bad Request**: `interval` is required when `aggregationTypes` is provided
- **400 Bad Request**: `aggregationTypes` is required when `interval` is provided
- **400 Bad Request**: Invalid aggregation types (valid: min, max, avg, sum)
- **404 Not Found**: Stream with snake_case name not found

---

### GET /observations/aggregation-metadata
**Description**: Get available aggregation types and interval options

**Response**: Metadata about aggregation capabilities

---

## Asset APIs

### GET /assets/by-entity
**Description**: Get assets with streams for an entity

**Query Parameters** (required):
- `entityType` (string, required): Entity type
- `entityId` (string, required): Entity ID (UUID)

**Response**: Array of assets with their data streams

---

## App Config APIs

### GET /app-config
**Description**: Get public application configuration (no auth required)

**Response**: Public configuration object

---

## Enum Reference

The following enums are used throughout the API. Use these exact values when making requests.

### User Status
**Used in**: User Management APIs

| Value | Description |
|-------|-------------|
| `active` | User account is active and can login |
| `inactive` | User account is inactive |
| `suspended` | User account is suspended |

---

### Task Mode
**Used in**: Task Management APIs

| Value | Description |
|-------|-------------|
| `draft` | Task is in draft mode |
| `published` | Task is published and active |

---

### Task Status
**Used in**: Task Management APIs

| Value | Description |
|-------|-------------|
| `todo` | Task is pending |
| `in_progress` | Task is currently being worked on |
| `on_hold` | Task is temporarily on hold |
| `in_review` | Task is under review |
| `completed` | Task has been completed |
| `cancelled` | Task has been cancelled |

---

### Task Priority
**Used in**: Task Management APIs

| Value | Description |
|-------|-------------|
| `low` | Low priority task |
| `medium` | Medium priority task (default) |
| `high` | High priority task |
| `urgent` | Urgent priority task |

---

### Cultivation Stage
**Used in**: Cultivation Management APIs

| Value | Description |
|-------|-------------|
| `sowing` | Sowing/planting stage |
| `germination` | Seed germination stage |
| `vegetative` | Vegetative growth stage |
| `flowering` | Flowering stage |
| `fruiting` | Fruit development stage |
| `maturation` | Crop maturation stage |
| `harvesting` | Harvesting stage |
| `post_harvest` | Post-harvest stage |

---

### Crop Plan Type
**Used in**: Crop Plan Management APIs

| Value | Description |
|-------|-------------|
| `simulation` | Simulation/planning crop plan |
| `trial` | Trial crop plan |
| `actual` | Actual crop plan (default) |

---

### Crop Plan Status
**Used in**: Crop Plan Management APIs

| Value | Description |
|-------|-------------|
| `planned` | Crop plan is in planning stage (default) |
| `in_progress` | Crop plan is currently in progress |
| `completed` | Crop plan has been completed |
| `cancelled` | Crop plan has been cancelled |

---

### Harvest Type
**Used in**: Crop Variety Management APIs

| Value | Description |
|-------|-------------|
| `single_harvest` | Single harvest crop |
| `multi_harvest` | Multiple harvest crop |

---

### Unit of Measure
**Used in**: Farm and Plot Management APIs

**Weight Units:**
- `kg` - Kilogram
- `g` - Gram
- `lbs` - Pounds
- `tons` - Tons

**Volume Units:**
- `l` - Liter
- `ml` - Milliliter
- `gal` - Gallon

**Count Units:**
- `nos` - Numbers
- `pcs` - Pieces
- `bags` - Bags
- `boxes` - Boxes
- `bottles` - Bottles
- `cans` - Cans

**Area Units:**
- `acre` - Acre
- `hectare` - Hectare
- `sqm` - Square meter
- `sqft` - Square feet

**Length Units:**
- `m` - Meter
- `cm` - Centimeter
- `ft` - Feet

**Time Units:**
- `hours` - Hours
- `days` - Days
- `weeks` - Weeks
- `months` - Months

---

### Equipment Category
**Used in**: Equipment Management APIs

| Value | Description |
|-------|-------------|
| `TILLAGE` | Tillage equipment |
| `IRRIGATION` | Irrigation equipment |
| `SPRAYING` | Spraying equipment |
| `HARVESTING` | Harvesting equipment |
| `SEEDING` | Seeding equipment |
| `PROCESSING` | Processing equipment |
| `TRANSPORT` | Transport equipment |
| `MEASUREMENT` | Measurement equipment |
| `OTHER` | Other equipment |

---

### Competency Level
**Used in**: Competency Management APIs

| Value | Description |
|-------|-------------|
| `BASIC` | Basic competency level |
| `INTERMEDIATE` | Intermediate competency level |
| `ADVANCED` | Advanced competency level |
| `EXPERT` | Expert competency level |

---

### Input Type
**Used in**: Input Management APIs

| Value | Description |
|-------|-------------|
| `ORGANIC_MANURE` | Organic manure |
| `FERTILIZER` | Fertilizer |
| `SEED` | Seed |
| `PESTICIDE` | Pesticide |
| `HERBICIDE` | Herbicide |
| `FUNGICIDE` | Fungicide |
| `BIOAGENT` | Bioagent |
| `OTHER` | Other input type |

---

### UOM (Unit of Measure)
**Used in**: Input Management APIs, POP Task Input APIs, SWI APIs

| Value | Description |
|-------|-------------|
| `KG` | Kilogram |
| `G` | Gram |
| `LBS` | Pounds |
| `TONS` | Tons |
| `LITER` | Liter |
| `ML` | Milliliter |
| `NUMBERS` | Numbers/Count |
| `ACRE` | Acre |
| `HECTARE` | Hectare |
| `OTHER` | Other unit |

---

### POP Type
**Used in**: Package of Practices Management APIs

| Value | Description |
|-------|-------------|
| `ACTUAL` | Actual POP |
| `PLANNED` | Planned POP |
| `TEMPLATE` | Template POP |

---

### POP Status
**Used in**: Package of Practices Management APIs

| Value | Description |
|-------|-------------|
| `DRAFT` | POP is in draft status |
| `REVIEW` | POP is under review |
| `PUBLISHED` | POP is published |
| `ARCHIVED` | POP is archived |

---

### Application Method
**Used in**: POP Task Management APIs

| Value | Description |
|-------|-------------|
| `SOIL_APPLICATION` | Soil application |
| `SOIL_DRENCHING` | Soil drenching |
| `FOLIAR_SPRAY` | Foliar spray |
| `SEED_TREATMENT` | Seed treatment |
| `DRIP_IRRIGATION` | Drip irrigation |
| `BROADCAST` | Broadcast application |
| `OTHER` | Other application method |

---

### SWI Category
**Used in**: Standard Work Instructions Management APIs

| Value | Description |
|-------|-------------|
| `TREATMENT` | Treatment SWI |
| `PLANTING` | Planting SWI |
| `FERTILIZATION` | Fertilization SWI |
| `IRRIGATION` | Irrigation SWI |
| `PEST_CONTROL` | Pest control SWI |
| `HARVESTING` | Harvesting SWI |
| `POST_HARVEST` | Post-harvest SWI |
| `MAINTENANCE` | Maintenance SWI |
| `OTHER` | Other SWI category |

---

### SWI Status
**Used in**: Standard Work Instructions Management APIs

| Value | Description |
|-------|-------------|
| `DRAFT` | SWI is in draft status |
| `REVIEW` | SWI is under review |
| `PUBLISHED` | SWI is published |
| `ARCHIVED` | SWI is archived |

---


## Error Codes

The following HTTP error codes are actually used in the backend:

### 400 Bad Request
Used when:
- No file uploaded
- Invalid file type
- File size exceeds limit
- Invalid request parameters
- Invalid date format
- Date range validation fails (e.g., from must be before to)
- Missing required fields (e.g., device_id or asset_name)
- Invalid value combinations (e.g., must provide exactly one of valueNumeric or valueText)
- Active assignment already exists
- Assignment already ended

### 401 Unauthorized
Used when:
- Invalid credentials during login
- Missing or invalid Authorization header
- Invalid refresh token
- Failed to parse credentials

### 403 Forbidden
Used when:
- User lacks required permissions for the operation

### 404 Not Found
Used when:
- Resource with specified ID not found (User, Farm, Plot, Crop, Variety, Role, Permission, Asset, Data Stream, Forecast Run, etc.)
- Owner not found when creating farm
- Asset type not found
- No forecast runs found for data stream
- Stream with specified name not found

### 409 Conflict
Used when:
- Resource already exists (duplicate)
- Permission already exists
- Permission with same resource and action already exists
- externalId already exists for asset type
- Stream name must be unique per asset
- Asset type name already exists

### 500 Internal Server Error
Used for:
- Unexpected server errors
- Database errors
- External service failures

---

## Task and Activity Management Workflows

This section describes the complete lifecycle and best practices for managing tasks and activities.

### Task Lifecycle

Tasks follow a defined status progression with automatic timestamp tracking:

```
TODO → IN_PROGRESS → COMPLETED
  ↓         ↓
CANCELLED ←┘
```

#### Status Transitions

| From Status | To Status | API Endpoint | Auto-set Field | Validation |
|-------------|-----------|--------------|----------------|------------|
| `TODO` | `IN_PROGRESS` | `POST /tasks/:id/start` | `startedAt` | Must be in TODO |
| `IN_PROGRESS` | `COMPLETED` | `POST /tasks/:id/complete` | `completedAt` | Must be in IN_PROGRESS |
| `TODO` | `CANCELLED` | `POST /tasks/:id/cancel` | `cancelledAt`, `cancellationReason` | Must be in TODO or IN_PROGRESS |
| `IN_PROGRESS` | `CANCELLED` | `POST /tasks/:id/cancel` | `cancelledAt`, `cancellationReason` | Must be in TODO or IN_PROGRESS |

**Important Notes**:
- All status transitions are validated - invalid transitions return 400 Bad Request
- Timestamps are set automatically and cannot be manually specified
- All transitions are logged to changelog for audit trail
- Use dedicated endpoints for status transitions instead of PATCH /tasks/:id

#### Complete Task Flow Example

```bash
# 1. Create a task (status: TODO by default)
POST /tasks
{
  "taskTitle": "Irrigate Field A",
  "categoryId": "category-uuid",
  "assigneeId": "user-uuid",
  "farmId": "farm-uuid",
  "scheduledDate": "2026-01-10T08:00:00Z"
}

# 2. Start the task (TODO → IN_PROGRESS)
POST /tasks/{task-id}/start
# Response includes: "status": "in_progress", "startedAt": "2026-01-10T08:15:00Z"

# 3. Create activities for the task
POST /activities
{
  "taskId": "{task-id}",
  "activityType": "Irrigation",
  "executorId": "user-uuid",
  "labourHours": 2.5,
  "startedAt": "2026-01-10T08:15:00Z",
  "endedAt": "2026-01-10T10:45:00Z"
}

# 4. Add attachments to activity
POST /activities/{activity-id}/attachments
{
  "fileUrl": "https://s3.amazonaws.com/bucket/photo.jpg",
  "fileType": "Image",
  "fileKey": "activity-attachments/photo.jpg"
}

# 5. Complete the task (IN_PROGRESS → COMPLETED)
POST /tasks/{task-id}/complete
# Response includes: "status": "completed", "completedAt": "2026-01-10T10:50:00Z"
```

#### Cancellation Flow Example

```bash
# Cancel a task with reason
POST /tasks/{task-id}/cancel
{
  "cancellationReason": "Weather conditions not suitable - heavy rain forecast"
}
# Response includes: "status": "cancelled", "cancelledAt": "2026-01-10T07:00:00Z"
```

---

### Activity Management

Activities represent the actual work performed, often associated with tasks.

#### Activity Creation Patterns

**Pattern 1: Activity linked to Task**
```bash
POST /activities
{
  "taskId": "task-uuid",
  "activityType": "Weeding",
  "executorId": "user-uuid",
  "farmId": "farm-uuid",
  "plotId": "plot-uuid",
  "labourCount": 3,
  "labourHours": 6.0,
  "startedAt": "2026-01-10T08:00:00Z",
  "endedAt": "2026-01-10T14:00:00Z"
}
```

**Pattern 2: Standalone Activity (no task)**
```bash
POST /activities
{
  "activityType": "Observation",
  "executorId": "user-uuid",
  "farmId": "farm-uuid",
  "plotId": "plot-uuid",
  "description": "Pest infestation observed in northwest corner",
  "geoLocation": {
    "type": "Point",
    "coordinates": [77.1234, 28.5678]
  }
}
```

#### Activity Attachment Workflow

1. **Upload File to S3** (optional - use presigned URL):
   ```bash
   # Get presigned URL
   POST /upload/presigned-url
   {
     "fileName": "field_photo.jpg",
     "contentType": "image/jpeg",
     "folder": "activity-attachments"
   }
   
   # Upload file to S3 using presigned URL (from frontend)
   PUT <presigned-url>
   # File content in body
   ```

2. **Create Attachment Record**:
   ```bash
   POST /activities/{activity-id}/attachments
   {
     "fileUrl": "https://s3.amazonaws.com/bucket/activity-attachments/uuid.jpg",
     "fileType": "Image",
     "fileKey": "activity-attachments/uuid.jpg"
   }
   ```

3. **Retrieve Attachments**:
   ```bash
   GET /activities/{activity-id}/attachments
   # Returns array of all attachments for the activity
   ```

4. **Delete Attachment**:
   ```bash
   DELETE /activities/{activity-id}/attachments/{attachment-id}
   # Deletes database record and attempts S3 cleanup
   ```

---

### Best Practices

#### Task Management
1. **Always use dedicated status transition endpoints** instead of PATCH for status changes
2. **Provide cancellation reasons** for audit trail and future analysis
3. **Create tasks in draft mode** if they need review before publishing
4. **Use scheduled dates** for planning and filtering upcoming work
5. **Link tasks to entities** (farm, plot, cultivation) for better organization

#### Activity Management
1. **Link activities to tasks** when they represent task execution
2. **Record executor information** for accountability
3. **Capture timestamps** (startedAt, endedAt) for accurate time tracking
4. **Use geoLocation** for field activities to track where work was done
5. **Track labour metrics** (labourCount, labourHours) for cost analysis

#### Attachment Management
1. **Always provide fileKey** when uploading to S3 for automatic cleanup
2. **Use appropriate fileType** enum for proper categorization
3. **Consider file size limits** (check upload service configuration)
4. **Use presigned URLs** for direct S3 uploads to reduce server load
5. **Delete unused attachments** to avoid orphaned files in S3

#### Querying and Filtering
1. **Use multi-value filters** for efficient bulk queries:
   ```bash
   GET /tasks?status=todo,in_progress&farmId=farm1,farm2
   ```
2. **Combine time ranges with filters** for precise data retrieval:
   ```bash
   GET /activities?farmId=farm1&createdFrom=2026-01-01T00:00:00Z&createdTo=2026-01-31T23:59:59Z
   ```
3. **Use pagination** for large result sets to improve performance

---

## General Notes

- All authenticated endpoints require a valid JWT token in the Authorization header: `Bearer <token>`
- All timestamps should be in ISO 8601 format (e.g., "2025-11-20T08:37:03.375Z")
- UUIDs must be valid v4 UUIDs
- Pagination defaults: page=1, limit=10
- All DELETE operations return 204 No Content on success
- All POST operations for creation return 201 Created on success
- All PATCH/PUT operations return 200 OK with updated resource
- All GET operations return 200 OK with requested data
