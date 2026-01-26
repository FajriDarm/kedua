#!/bin/bash

# Affillink API Testing Script
# Usage: bash test_api.sh

echo "======================================"
echo "🧪 Affillink API Testing Script"
echo "======================================"
echo ""

API_URL="http://localhost:5000/api"
EMAIL="test$(date +%s)@example.com"
PASSWORD="TestPass123"
TOKEN=""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print results
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ $2${NC}"
    else
        echo -e "${RED}❌ $2${NC}"
    fi
}

# Test 1: Health Check
echo -e "${YELLOW}Test 1: Health Check${NC}"
curl -s "$API_URL/health" | jq '.'
echo ""

# Test 2: Register
echo -e "${YELLOW}Test 2: Register New User${NC}"
echo "Email: $EMAIL"
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"Test User\", \"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")

echo "$REGISTER_RESPONSE" | jq '.'
echo ""

# Test 3: Login
echo -e "${YELLOW}Test 3: Login User${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")

echo "$LOGIN_RESPONSE" | jq '.'

# Extract token
TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.token // empty')

if [ -z "$TOKEN" ]; then
    echo -e "${RED}Failed to get token${NC}"
    exit 1
fi

echo -e "${GREEN}Token received: ${TOKEN:0:20}...${NC}"
echo ""

# Test 4: Verify Token
echo -e "${YELLOW}Test 4: Verify Token${NC}"
curl -s -X GET "$API_URL/auth/verify" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# Test 5: Get Current User
echo -e "${YELLOW}Test 5: Get Current User${NC}"
curl -s -X GET "$API_URL/auth/me" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# Test 6: Invalid Token
echo -e "${YELLOW}Test 6: Test Invalid Token${NC}"
curl -s -X GET "$API_URL/auth/verify" \
  -H "Authorization: Bearer invalid_token_123" | jq '.'
echo ""

# Test 7: Missing Token
echo -e "${YELLOW}Test 7: Test Missing Token${NC}"
curl -s -X GET "$API_URL/auth/verify" | jq '.'
echo ""

echo "======================================"
echo "✅ Testing Complete!"
echo "======================================"
