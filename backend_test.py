#!/usr/bin/env python3

import requests
import sys
import json
import io
from datetime import datetime
from pathlib import Path

class Afepanou_BugFix_Tester:
    def __init__(self, base_url="https://haitian-connect.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_category_id = None
        self.created_banner_id = None
        self.created_media_id = None

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")
        return success

    def run_api_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        if not files:  # Only set Content-Type for non-file uploads
            headers['Content-Type'] = 'application/json'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    headers.pop('Content-Type', None)
                    response = requests.post(url, headers=headers, data=data, files=files, timeout=10)
                else:
                    response = requests.post(url, headers=headers, json=data, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, headers=headers, json=data, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json() if response.text else {}
                    return self.log_test(name, True, f"Status: {response.status_code}"), response_data
                except:
                    return self.log_test(name, True, f"Status: {response.status_code}"), {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                return self.log_test(name, False, error_msg), {}

        except Exception as e:
            return self.log_test(name, False, f"Error: {str(e)}"), {}

    def test_admin_login(self):
        """Test admin login with provided credentials"""
        print("\n🔐 Testing Admin Authentication...")
        
        success, response = self.run_api_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={
                "email": "admin@afepanou.ht",
                "password": "admin123"
            }
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_category_crud(self):
        """Test category CRUD operations"""
        print("\n📁 Testing Category CRUD Operations...")
        
        # 1. Create a new category
        category_data = {
            "name": "Test Category Bug Fix",
            "description": "Testing category creation for bug fix",
            "icon": "🧪",
            "display_order": 999
        }
        
        success, response = self.run_api_test(
            "Create Category",
            "POST",
            "categories",
            200,
            data=category_data
        )
        
        if success and 'id' in response:
            self.created_category_id = response['id']
            print(f"   Created category ID: {self.created_category_id}")
        
        # 2. Get all categories (admin endpoint)
        success, response = self.run_api_test(
            "Get Categories (Admin)",
            "GET",
            "categories",
            200
        )
        
        if success:
            print(f"   Found {len(response)} categories in admin view")
        
        # 3. Update the category
        if self.created_category_id:
            update_data = {
                **category_data,
                "name": "Updated Test Category",
                "description": "Updated description for bug fix testing"
            }
            
            success, response = self.run_api_test(
                "Update Category",
                "PUT",
                f"categories/{self.created_category_id}",
                200,
                data=update_data
            )

    def test_public_categories_endpoint(self):
        """Test public categories endpoint - Bug Fix #2"""
        print("\n🌐 Testing Public Categories Endpoint (Bug Fix #2)...")
        
        # This is the endpoint used by CategoriesPage.jsx
        success, response = self.run_api_test(
            "Get Shop Categories (Public)",
            "GET",
            "shop/categories",
            200
        )
        
        if success:
            print(f"   Public categories endpoint returned {len(response)} categories")
            if len(response) > 0:
                print(f"   Sample category: {response[0].get('name', 'N/A')}")
            else:
                print("   ⚠️  No categories found - newly created categories should appear here")

    def test_category_image_upload(self):
        """Test category image upload - Bug Fix #1"""
        print("\n🖼️  Testing Category Image Upload (Bug Fix #1)...")
        
        if not self.created_category_id:
            print("   ⚠️  No category ID available for image upload test")
            return
        
        # Create a simple test image file
        test_image_content = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\tpHYs\x00\x00\x0b\x13\x00\x00\x0b\x13\x01\x00\x9a\x9c\x18\x00\x00\x00\nIDATx\x9cc\xf8\x00\x00\x00\x01\x00\x01\x00\x00\x00\x00IEND\xaeB`\x82'
        
        files = {
            'file': ('test_category.png', io.BytesIO(test_image_content), 'image/png')
        }
        
        success, response = self.run_api_test(
            "Upload Category Image",
            "POST",
            f"categories/{self.created_category_id}/upload-image",
            200,
            files=files
        )
        
        if success and 'image_url' in response:
            print(f"   Image uploaded successfully: {response['image_url']}")

    def test_banner_operations(self):
        """Test banner CRUD and image upload"""
        print("\n🎯 Testing Banner Operations...")
        
        # 1. Create a banner
        banner_data = {
            "title": "Test Banner Bug Fix",
            "description": "Testing banner for bug fixes",
            "image_url": "placeholder",
            "link_url": "/shop/catalog",
            "display_order": 999,
            "active": True
        }
        
        success, response = self.run_api_test(
            "Create Banner",
            "POST",
            "banners",
            200,
            data=banner_data
        )
        
        if success and 'id' in response:
            self.created_banner_id = response['id']
            print(f"   Created banner ID: {self.created_banner_id}")
            
            # Test banner image upload
            test_image_content = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\tpHYs\x00\x00\x0b\x13\x00\x00\x0b\x13\x01\x00\x9a\x9c\x18\x00\x00\x00\nIDATx\x9cc\xf8\x00\x00\x00\x01\x00\x01\x00\x00\x00\x00IEND\xaeB`\x82'
            
            files = {
                'file': ('test_banner.png', io.BytesIO(test_image_content), 'image/png')
            }
            
            success, response = self.run_api_test(
                "Upload Banner Image",
                "POST",
                f"banners/{self.created_banner_id}/upload-image",
                200,
                files=files
            )

    def test_media_content_operations(self):
        """Test media content CRUD and image upload"""
        print("\n📺 Testing Media Content Operations...")
        
        # 1. Create media content
        media_data = {
            "title": "Test Media Bug Fix",
            "description": "Testing media content for bug fixes",
            "product_tags": ["test", "bugfix"],
            "display_order": 999,
            "active": True
        }
        
        success, response = self.run_api_test(
            "Create Media Content",
            "POST",
            "media-content",
            200,
            data=media_data
        )
        
        if success and 'id' in response:
            self.created_media_id = response['id']
            print(f"   Created media content ID: {self.created_media_id}")
            
            # Test media content image upload - Bug Fix #1
            test_image_content = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\tpHYs\x00\x00\x0b\x13\x00\x00\x0b\x13\x01\x00\x9a\x9c\x18\x00\x00\x00\nIDATx\x9cc\xf8\x00\x00\x00\x01\x00\x01\x00\x00\x00\x00IEND\xaeB`\x82'
            
            files = {
                'file': ('test_media.png', io.BytesIO(test_image_content), 'image/png')
            }
            
            success, response = self.run_api_test(
                "Upload Media Content Image",
                "POST",
                f"media-content/{self.created_media_id}/upload-image",
                200,
                files=files
            )

    def cleanup_test_data(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        if self.created_category_id:
            self.run_api_test(
                "Delete Test Category",
                "DELETE",
                f"categories/{self.created_category_id}",
                200
            )
        
        if self.created_banner_id:
            self.run_api_test(
                "Delete Test Banner",
                "DELETE",
                f"banners/{self.created_banner_id}",
                200
            )
        
        if self.created_media_id:
            self.run_api_test(
                "Delete Test Media Content",
                "DELETE",
                f"media-content/{self.created_media_id}",
                200
            )

    def run_all_tests(self):
        """Run all backend tests for bug fixes"""
        print("🚀 Starting AFEPANOU Bug Fix Backend Tests")
        print("=" * 60)
        
        # Test admin authentication first
        if not self.test_admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        # Test all bug fixes
        self.test_category_crud()
        self.test_public_categories_endpoint()
        self.test_category_image_upload()
        self.test_banner_operations()
        self.test_media_content_operations()
        
        # Cleanup
        self.cleanup_test_data()
        
        # Print results
        print("\n" + "=" * 60)
        print(f"📊 Backend Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        return success_rate > 80

def main():
    tester = Afepanou_BugFix_Tester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())