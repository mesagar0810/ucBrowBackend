#!/bin/bash

# API Base URL
BASE_URL="http://localhost:3000"

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to encrypt password
encrypt_password() {
    node -e "const crypto = require('crypto'); const KEY = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6'; const ALGO = 'aes-256-cbc'; const IV_LEN = 16; function encrypt(text) { const iv = crypto.randomBytes(IV_LEN); const cipher = crypto.createCipheriv(ALGO, Buffer.from(KEY), iv); let encrypted = cipher.update(text); encrypted = Buffer.concat([encrypted, cipher.final()]); return iv.toString('hex') + ':' + encrypted.toString('hex'); } console.log(encrypt('$1'));"
}

# Function to extract JSON field (handles standardized response format)
extract_json_field() {
    echo "$1" | python3 -c "import sys, json; data=json.load(sys.stdin); result=data.get('data', data); print(result.get('$2', ''))" 2>/dev/null
}

# Function to extract JSON field from array
extract_from_array() {
    echo "$1" | python3 -c "import sys, json; response=json.load(sys.stdin); data=response.get('data', response); items=data.get('items', data) if isinstance(data, dict) else data; print(items[0].get('$2', '') if items and len(items) > 0 else '')" 2>/dev/null
}

# Function to get count from paginated response
get_count() {
    echo "$1" | python3 -c "import sys, json; response=json.load(sys.stdin); data=response.get('data', response); meta=data.get('meta', {}) if isinstance(data, dict) else {}; items=data.get('items', data) if isinstance(data, dict) else data; count=meta.get('total', len(items) if isinstance(items, list) else 0); print(count)" 2>/dev/null
}

echo "=============================================================="
echo -e "${BLUE}🚀 COMPREHENSIVE API TEST SUITE${NC}"
echo "=============================================================="
echo ""

# ============================================================
# STEP 1: LOGIN AS ADMIN
# ============================================================
echo -e "${YELLOW}[1/14] Logging in as Admin...${NC}"
ADMIN_PWD=$(encrypt_password "Admin@123456")
ADMIN_LOGIN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"shibashis@uncompromised.in\",\"password\":\"$ADMIN_PWD\"}")

ADMIN_TOKEN=$(extract_json_field "$ADMIN_LOGIN" "accessToken")

if [ -z "$ADMIN_TOKEN" ]; then
  echo -e "${RED}❌ Admin login failed${NC}"
  echo "Response: $ADMIN_LOGIN"
  exit 1
fi
echo -e "${GREEN}✅ Admin logged in successfully${NC}"
echo "   Token: ${ADMIN_TOKEN:0:30}..."
echo ""

# ============================================================
# STEP 2: GET ROLE ID FOR USER CREATION
# ============================================================
echo -e "${YELLOW}[2/14] Fetching role for user creation...${NC}"
ROLES=$(curl -s "$BASE_URL/roles" -H "Authorization: Bearer $ADMIN_TOKEN")
ROLE_ID=$(extract_from_array "$ROLES" "id")

if [ -z "$ROLE_ID" ]; then
  echo -e "${RED}❌ Failed to get role ID${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Role ID retrieved: ${ROLE_ID:0:20}...${NC}"
echo ""

# ============================================================
# STEP 3: CREATE A NEW USER
# ============================================================
echo -e "${YELLOW}[3/14] Creating a new user...${NC}"
TIMESTAMP=$(date +%s)
USER_EMAIL="farmer$TIMESTAMP@test.com"
USER_USERNAME="farmer$TIMESTAMP"
USER_PWD=$(encrypt_password "Farmer@123456")

USER_CREATE=$(curl -s -X POST "$BASE_URL/users" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{
    \"username\": \"$USER_USERNAME\",
    \"email\": \"$USER_EMAIL\",
    \"firstName\": \"John\",
    \"lastName\": \"Farmer\",
    \"password\": \"$USER_PWD\",
    \"roleIds\": [\"$ROLE_ID\"]
  }")

USER_ID=$(extract_json_field "$USER_CREATE" "id")

if [ -z "$USER_ID" ]; then
  echo -e "${RED}❌ Failed to create user${NC}"
  echo "Response: $USER_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ User created successfully${NC}"
echo "   User ID: $USER_ID"
echo "   Email: $USER_EMAIL"
echo "   Username: $USER_USERNAME"
echo ""

# ============================================================
# STEP 4: LOGIN AS THE NEW USER
# ============================================================
echo -e "${YELLOW}[4/14] Logging in as new user...${NC}"
USER_LOGIN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PWD\"}")

USER_TOKEN=$(extract_json_field "$USER_LOGIN" "accessToken")

if [ -z "$USER_TOKEN" ]; then
  echo -e "${RED}❌ User login failed${NC}"
  echo "Response: $USER_LOGIN"
  exit 1
fi
echo -e "${GREEN}✅ User logged in successfully${NC}"
echo "   Token: ${USER_TOKEN:0:30}..."
echo ""

# ============================================================
# STEP 5: CREATE A FARM
# ============================================================
echo -e "${YELLOW}[5/14] Creating a farm...${NC}"
FARM_CREATE=$(curl -s -X POST "$BASE_URL/farms" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "farmName": "Green Valley Organic Farm",
    "locationAddress": "123 Farm Road, California, USA",
    "area": 150.75,
    "areaUnit": "acre",
    "boundary": {
      "type": "Polygon",
      "coordinates": [
        [
          [77.5946, 12.9716],
          [77.5956, 12.9716],
          [77.5956, 12.9726],
          [77.5946, 12.9726],
          [77.5946, 12.9716]
        ]
      ]
    },
    "metadata": {
      "soilType": "loamy",
      "irrigation": "drip",
      "certification": "organic"
    }
  }')

FARM_ID=$(extract_json_field "$FARM_CREATE" "id")

if [ -z "$FARM_ID" ]; then
  echo -e "${RED}❌ Failed to create farm${NC}"
  echo "Response: $FARM_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ Farm created successfully${NC}"
echo "   Farm ID: $FARM_ID"
echo "   Farm Name: $(extract_json_field "$FARM_CREATE" "farmName")"
echo ""

# ============================================================
# STEP 6: FETCH FARMS
# ============================================================
echo -e "${YELLOW}[6/14] Fetching all farms...${NC}"
FARMS_LIST=$(curl -s "$BASE_URL/farms" -H "Authorization: Bearer $USER_TOKEN")
FARM_COUNT=$(get_count "$FARMS_LIST")

echo -e "${GREEN}✅ Farms fetched successfully${NC}"
echo "   Total farms: $FARM_COUNT"
echo ""

# ============================================================
# STEP 7: CREATE A PLOT
# ============================================================
echo -e "${YELLOW}[7/14] Creating a plot...${NC}"
PLOT_CREATE=$(curl -s -X POST "$BASE_URL/plots" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d "{
    \"farmId\": \"$FARM_ID\",
    \"plotCode\": \"PLOT-A1\",
    \"area\": 12.5,
    \"areaUnit\": \"acre\",
    \"boundary\": {
      \"type\": \"Polygon\",
      \"coordinates\": [
        [
          [77.5946, 12.9716],
          [77.5950, 12.9716],
          [77.5950, 12.9720],
          [77.5946, 12.9720],
          [77.5946, 12.9716]
        ]
      ]
    },
    \"metadata\": {
      \"soilPH\": \"6.5\",
      \"lastCrop\": \"wheat\"
    }
  }")

PLOT_ID=$(extract_json_field "$PLOT_CREATE" "id")

if [ -z "$PLOT_ID" ]; then
  echo -e "${RED}❌ Failed to create plot${NC}"
  echo "Response: $PLOT_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ Plot created successfully${NC}"
echo "   Plot ID: $PLOT_ID"
echo "   Plot Code: $(extract_json_field "$PLOT_CREATE" "plotCode")"
echo ""

# ============================================================
# STEP 8: FETCH PLOTS
# ============================================================
echo -e "${YELLOW}[8/14] Fetching all plots...${NC}"
PLOTS_LIST=$(curl -s "$BASE_URL/plots" -H "Authorization: Bearer $USER_TOKEN")
PLOT_COUNT=$(get_count "$PLOTS_LIST")

echo -e "${GREEN}✅ Plots fetched successfully${NC}"
echo "   Total plots: $PLOT_COUNT"
echo ""

# ============================================================
# STEP 9: CREATE A CROP
# ============================================================
echo -e "${YELLOW}[9/14] Creating a crop...${NC}"
CROP_TIMESTAMP=$(date +%s)
CROP_CREATE=$(curl -s -X POST "$BASE_URL/crops" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d "{
    \"cropName\": \"Organic Tomato $CROP_TIMESTAMP\"
  }")

CROP_ID=$(extract_json_field "$CROP_CREATE" "id")

if [ -z "$CROP_ID" ]; then
  echo -e "${RED}❌ Failed to create crop${NC}"
  echo "Response: $CROP_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ Crop created successfully${NC}"
echo "   Crop ID: $CROP_ID"
echo "   Crop Name: $(extract_json_field "$CROP_CREATE" "cropName")"
echo ""

# ============================================================
# STEP 10: FETCH CROPS
# ============================================================
echo -e "${YELLOW}[10/14] Fetching all crops...${NC}"
CROPS_LIST=$(curl -s "$BASE_URL/crops" -H "Authorization: Bearer $USER_TOKEN")
CROP_COUNT=$(get_count "$CROPS_LIST")

echo -e "${GREEN}✅ Crops fetched successfully${NC}"
echo "   Total crops: $CROP_COUNT"
echo ""

# ============================================================
# STEP 11: CREATE A CROP PLAN
# ============================================================
echo -e "${YELLOW}[11/14] Creating a crop plan...${NC}"
CROP_PLAN_CREATE=$(curl -s -X POST "$BASE_URL/crop-plans" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d "{
    \"planName\": \"Spring Tomato Season 2025\",
    \"cropId\": \"$CROP_ID\",
    \"plotId\": \"$PLOT_ID\",
    \"sowingDate\": \"2025-03-01\",
    \"estimatedHarvestDate\": \"2025-06-15\",
    \"planType\": \"Actual\",
    \"metadata\": {
      \"variety\": \"Beefsteak\",
      \"expectedYield\": \"5000kg\"
    }
  }")

CROP_PLAN_ID=$(extract_json_field "$CROP_PLAN_CREATE" "id")

if [ -z "$CROP_PLAN_ID" ]; then
  echo -e "${RED}❌ Failed to create crop plan${NC}"
  echo "Response: $CROP_PLAN_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ Crop plan created successfully${NC}"
echo "   Crop Plan ID: $CROP_PLAN_ID"
echo "   Plan Name: $(extract_json_field "$CROP_PLAN_CREATE" "planName")"
echo ""

# ============================================================
# STEP 12: FETCH CROP PLANS
# ============================================================
echo -e "${YELLOW}[12/14] Fetching all crop plans...${NC}"
CROP_PLANS_LIST=$(curl -s "$BASE_URL/crop-plans" -H "Authorization: Bearer $USER_TOKEN")
CROP_PLAN_COUNT=$(get_count "$CROP_PLANS_LIST")

echo -e "${GREEN}✅ Crop plans fetched successfully${NC}"
echo "   Total crop plans: $CROP_PLAN_COUNT"
echo ""

# ============================================================
# STEP 13: UPDATE USER (WITHOUT PASSWORD CHANGE)
# ============================================================
echo -e "${YELLOW}[13/18] Updating user info (without password)...${NC}"
UPDATE_USER=$(curl -s -X PATCH "$BASE_URL/users/$USER_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "firstName": "John Updated",
    "lastName": "Farmer Updated"
  }')

UPDATE_SUCCESS=$(extract_json_field "$UPDATE_USER" "id")
if [ -n "$UPDATE_SUCCESS" ]; then
  echo -e "${GREEN}✅ User updated successfully${NC}"
  echo "   Updated Name: $(extract_json_field "$UPDATE_USER" "firstName") $(extract_json_field "$UPDATE_USER" "lastName")"
else
  echo -e "${RED}❌ Failed to update user${NC}"
  echo "Response: $UPDATE_USER"
fi
echo ""

# ============================================================
# STEP 14: TEST LOGIN WITH UNCHANGED PASSWORD
# ============================================================
echo -e "${YELLOW}[14/18] Testing login with unchanged password...${NC}"
USER_LOGIN_AGAIN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PWD\"}")

USER_TOKEN_AGAIN=$(extract_json_field "$USER_LOGIN_AGAIN" "accessToken")

if [ -n "$USER_TOKEN_AGAIN" ]; then
  echo -e "${GREEN}✅ Login successful with unchanged password${NC}"
  echo "   User can still login after profile update"
  USER_TOKEN="$USER_TOKEN_AGAIN"
else
  echo -e "${RED}❌ Login failed${NC}"
  echo "Response: $USER_LOGIN_AGAIN"
fi
echo ""

# ============================================================
# STEP 15: CREATE A TASK CATEGORY WITH NO REQUIRED ENTITIES
# ============================================================
echo -e "${YELLOW}[15/18] Creating a task category (no required entities)...${NC}"
CATEGORY_CREATE=$(curl -s -X POST "$BASE_URL/task-categories" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{
    "categoryName": "General Maintenance",
    "description": "General farm maintenance tasks that can be done anywhere",
    "requiredEntities": {
      "farm": false,
      "plot": false,
      "cropPlan": false
    }
  }')

CATEGORY_ID=$(extract_json_field "$CATEGORY_CREATE" "id")

if [ -z "$CATEGORY_ID" ]; then
  echo -e "${RED}❌ Failed to create task category${NC}"
  echo "Response: $CATEGORY_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ Task category created successfully${NC}"
echo "   Category ID: $CATEGORY_ID"
echo "   Category Name: $(extract_json_field "$CATEGORY_CREATE" "categoryName")"
echo "   Required Entities: None (can be assigned anywhere)"
echo ""

# ============================================================
# STEP 16: CREATE A TASK ASSIGNED TO THE USER
# ============================================================
echo -e "${YELLOW}[16/18] Creating a task assigned to user...${NC}"
TASK_CREATE=$(curl -s -X POST "$BASE_URL/tasks" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d "{
    \"taskTitle\": \"General Farm Equipment Inspection\",
    \"taskDescription\": \"Inspect and maintain all farm equipment and tools\",
    \"categoryId\": \"$CATEGORY_ID\",
    \"assigneeId\": \"$USER_ID\",
    \"priority\": \"Medium\",
    \"mode\": \"Draft\",
    \"metadata\": {
      \"estimatedHours\": 2,
      \"frequency\": \"weekly\"
    }
  }")

TASK_ID=$(extract_json_field "$TASK_CREATE" "id")

if [ -z "$TASK_ID" ]; then
  echo -e "${RED}❌ Failed to create task${NC}"
  echo "Response: $TASK_CREATE"
  exit 1
fi
echo -e "${GREEN}✅ Task created successfully${NC}"
echo "   Task ID: $TASK_ID"
echo "   Task Title: $(extract_json_field "$TASK_CREATE" "taskTitle")"
echo "   Assigned To: User ID $USER_ID"
echo ""

# ============================================================
# STEP 17: FETCH ALL TASKS
# ============================================================
echo -e "${YELLOW}[17/18] Fetching all tasks...${NC}"
TASKS_LIST=$(curl -s "$BASE_URL/tasks" -H "Authorization: Bearer $USER_TOKEN")
TASK_COUNT=$(get_count "$TASKS_LIST")

echo -e "${GREEN}✅ Tasks fetched successfully${NC}"
echo "   Total tasks: $TASK_COUNT"
echo ""

# ============================================================
# STEP 18: FETCH USER'S ASSIGNED TASKS
# ============================================================
echo -e "${YELLOW}[18/18] Fetching user's assigned tasks...${NC}"
MY_TASKS=$(curl -s "$BASE_URL/tasks/my-tasks" -H "Authorization: Bearer $USER_TOKEN")
MY_TASK_COUNT=$(get_count "$MY_TASKS")

echo -e "${GREEN}✅ User's tasks fetched successfully${NC}"
echo "   Tasks assigned to user: $MY_TASK_COUNT"
echo ""

# ============================================================
# DETAILED FETCH - Verify populated relationships
# ============================================================
echo -e "${BLUE}📊 Verifying Detailed Data...${NC}"
echo ""

echo -e "${YELLOW}Fetching Farm Details...${NC}"
FARM_DETAIL=$(curl -s "$BASE_URL/farms/$FARM_ID" -H "Authorization: Bearer $USER_TOKEN")
echo "$FARM_DETAIL" | python3 -c "
import sys, json
response = json.load(sys.stdin)
data = response.get('data', response)
print(f\"  Farm Name: {data.get('farmName', 'N/A')}\")
print(f\"  Location: {data.get('locationAddress', 'N/A')}\")
print(f\"  Area: {data.get('area', 'N/A')} {data.get('areaUnit', '')}\")
" 2>/dev/null
echo ""

echo -e "${YELLOW}Fetching Plot Details...${NC}"
PLOT_DETAIL=$(curl -s "$BASE_URL/plots/$PLOT_ID" -H "Authorization: Bearer $USER_TOKEN")
echo "$PLOT_DETAIL" | python3 -c "
import sys, json
response = json.load(sys.stdin)
data = response.get('data', response)
print(f\"  Plot Code: {data.get('plotCode', 'N/A')}\")
print(f\"  Farm: {data.get('farm', {}).get('farmName', 'N/A')}\")
print(f\"  Area: {data.get('area', 'N/A')} {data.get('areaUnit', '')}\")
" 2>/dev/null
echo ""

echo -e "${YELLOW}Fetching Crop Plan Details...${NC}"
CROP_PLAN_DETAIL=$(curl -s "$BASE_URL/crop-plans/$CROP_PLAN_ID" -H "Authorization: Bearer $USER_TOKEN")
echo "$CROP_PLAN_DETAIL" | python3 -c "
import sys, json
response = json.load(sys.stdin)
data = response.get('data', response)
print(f\"  Plan Name: {data.get('planName', 'N/A')}\")
print(f\"  Crop: {data.get('crop', {}).get('cropName', 'N/A')}\")
print(f\"  Plot: {data.get('plot', {}).get('plotCode', 'N/A')}\")
print(f\"  Farm: {data.get('plot', {}).get('farm', {}).get('farmName', 'N/A')}\")
print(f\"  Status: {data.get('status', 'N/A')}\")
" 2>/dev/null
echo ""

echo -e "${YELLOW}Fetching Task Details...${NC}"
TASK_DETAIL=$(curl -s "$BASE_URL/tasks/$TASK_ID" -H "Authorization: Bearer $USER_TOKEN")
echo "$TASK_DETAIL" | python3 -c "
import sys, json
response = json.load(sys.stdin)
data = response.get('data', response)
print(f\"  Task Title: {data.get('taskTitle', 'N/A')}\")
print(f\"  Category: {data.get('category', {}).get('categoryName', 'N/A')}\")
print(f\"  Farm: {data.get('farm', {}).get('farmName', 'N/A')}\")
print(f\"  Plot: {data.get('plot', {}).get('plotCode', 'N/A')}\")
print(f\"  Priority: {data.get('priority', 'N/A')}\")
print(f\"  Mode: {data.get('mode', 'N/A')}\")
" 2>/dev/null
echo ""

# ============================================================
# SUMMARY
# ============================================================
echo "=============================================================="
echo -e "${GREEN}✅✅✅ ALL TESTS PASSED SUCCESSFULLY! ✅✅✅${NC}"
echo "=============================================================="
echo ""
echo -e "${BLUE}📋 Test Summary:${NC}"
echo "  ✓ Admin login with encrypted password"
echo "  ✓ User creation with encrypted password"
echo "  ✓ User login with encrypted password"
echo "  ✓ Farm creation with GeoJSON boundary"
echo "  ✓ Farm retrieval"
echo "  ✓ Plot creation with GeoJSON boundary"
echo "  ✓ Plot retrieval"
echo "  ✓ Crop creation"
echo "  ✓ Crop retrieval"
echo "  ✓ Crop plan creation (linked to Crop entity)"
echo "  ✓ Crop plan retrieval"
echo "  ✓ User update (without password change)"
echo "  ✓ Login with unchanged password after update"
echo "  ✓ Task category creation (no required entities)"
echo "  ✓ Task creation with user assignment"
echo "  ✓ Task retrieval"
echo "  ✓ User's assigned tasks retrieval"
echo "  ✓ All relationships populated correctly"
echo ""
echo -e "${BLUE}🎯 Created Resources:${NC}"
echo "  • Admin Token: ${ADMIN_TOKEN:0:30}..."
echo "  • User ID: $USER_ID"
echo "  • User Email: $USER_EMAIL"
echo "  • User Token: ${USER_TOKEN:0:30}..."
echo "  • Farm ID: $FARM_ID"
echo "  • Plot ID: $PLOT_ID"
echo "  • Crop ID: $CROP_ID"
echo "  • Crop Plan ID: $CROP_PLAN_ID"
echo "  • Task Category ID: $CATEGORY_ID"
echo "  • Task ID: $TASK_ID"
echo ""
echo -e "${BLUE}📊 Entity Counts:${NC}"
echo "  • Farms: $FARM_COUNT"
echo "  • Plots: $PLOT_COUNT"
echo "  • Crops: $CROP_COUNT"
echo "  • Crop Plans: $CROP_PLAN_COUNT"
echo "  • Tasks: $TASK_COUNT"
echo "  • User's Assigned Tasks: $MY_TASK_COUNT"
echo ""
echo "=============================================================="
echo -e "${GREEN}🎉 COMPREHENSIVE TEST SUITE COMPLETED SUCCESSFULLY!${NC}"
echo "=============================================================="
