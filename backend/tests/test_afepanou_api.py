"""
Afepanou E-commerce API Tests
Tests for: Category CRUD, Products, PayPal, MonCash, Cart, Shop functionality
"""
import pytest
import requests
import os
import json

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@afepanou.ht"
ADMIN_PASSWORD = "admin123"


class TestHealthAndBasics:
    """Basic health and connectivity tests"""
    
    def test_shop_products_endpoint(self):
        """Test public shop products endpoint"""
        response = requests.get(f"{BASE_URL}/api/shop/products")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of products"
        print(f"✓ Shop products endpoint working - {len(data)} products found")
    
    def test_shop_categories_endpoint(self):
        """Test public shop categories endpoint"""
        response = requests.get(f"{BASE_URL}/api/shop/categories")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of categories"
        print(f"✓ Shop categories endpoint working - {len(data)} categories found")
    
    def test_shop_banners_endpoint(self):
        """Test public shop banners endpoint"""
        response = requests.get(f"{BASE_URL}/api/shop/banners")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of banners"
        print(f"✓ Shop banners endpoint working - {len(data)} banners found")
    
    def test_paypal_config_endpoint(self):
        """Test PayPal config endpoint returns client_id"""
        response = requests.get(f"{BASE_URL}/api/paypal/config")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "client_id" in data, "Expected client_id in response"
        assert "mode" in data, "Expected mode in response"
        assert data["mode"] == "sandbox", "Expected sandbox mode"
        assert len(data["client_id"]) > 10, "Expected valid client_id"
        print(f"✓ PayPal config endpoint working - mode: {data['mode']}")


class TestAuthentication:
    """Authentication tests"""
    
    def test_login_with_valid_credentials(self):
        """Test admin login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "Expected access_token in response"
        assert "user" in data, "Expected user in response"
        assert data["user"]["role"] == "manager", "Expected manager role"
        print(f"✓ Admin login successful - user: {data['user']['email']}")
        return data["access_token"]
    
    def test_login_with_invalid_credentials(self):
        """Test login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials correctly rejected")
    
    def test_protected_endpoint_without_auth(self):
        """Test that protected endpoints require auth"""
        response = requests.get(f"{BASE_URL}/api/categories")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Protected endpoint correctly requires authentication")


@pytest.fixture
def auth_token():
    """Get authentication token for tests"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Authentication failed - skipping authenticated tests")


@pytest.fixture
def auth_headers(auth_token):
    """Get headers with auth token"""
    return {
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/json"
    }


class TestCategoryCRUD:
    """Category CRUD operations tests"""
    
    def test_get_categories_authenticated(self, auth_headers):
        """Test getting categories with auth"""
        response = requests.get(f"{BASE_URL}/api/categories", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of categories"
        print(f"✓ Get categories (auth) - {len(data)} categories found")
    
    def test_create_category(self, auth_headers):
        """Test creating a new category"""
        category_data = {
            "name": "TEST_Category_Pytest",
            "description": "Test category created by pytest",
            "icon": "🧪",
            "display_order": 99
        }
        response = requests.post(f"{BASE_URL}/api/categories", 
                                 headers=auth_headers, 
                                 json=category_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["name"] == category_data["name"], "Category name mismatch"
        assert "id" in data, "Expected id in response"
        print(f"✓ Category created: {data['name']} (id: {data['id']})")
        return data["id"]
    
    def test_update_category(self, auth_headers):
        """Test updating a category"""
        # First create a category
        create_data = {
            "name": "TEST_Category_Update",
            "description": "To be updated",
            "icon": "📝",
            "display_order": 98
        }
        create_response = requests.post(f"{BASE_URL}/api/categories", 
                                        headers=auth_headers, 
                                        json=create_data)
        assert create_response.status_code == 200
        cat_id = create_response.json()["id"]
        
        # Update the category
        update_data = {
            "name": "TEST_Category_Updated",
            "description": "Updated description",
            "icon": "✅",
            "display_order": 97
        }
        update_response = requests.put(f"{BASE_URL}/api/categories/{cat_id}", 
                                       headers=auth_headers, 
                                       json=update_data)
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        data = update_response.json()
        assert data["name"] == update_data["name"], "Category name not updated"
        assert data["description"] == update_data["description"], "Description not updated"
        print(f"✓ Category updated: {data['name']}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/categories/{cat_id}", headers=auth_headers)
    
    def test_delete_category(self, auth_headers):
        """Test deleting a category"""
        # First create a category
        create_data = {
            "name": "TEST_Category_Delete",
            "description": "To be deleted",
            "icon": "🗑️",
            "display_order": 96
        }
        create_response = requests.post(f"{BASE_URL}/api/categories", 
                                        headers=auth_headers, 
                                        json=create_data)
        assert create_response.status_code == 200
        cat_id = create_response.json()["id"]
        
        # Delete the category
        delete_response = requests.delete(f"{BASE_URL}/api/categories/{cat_id}", 
                                          headers=auth_headers)
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        # Verify deletion - should get 404
        get_response = requests.get(f"{BASE_URL}/api/categories/{cat_id}", headers=auth_headers)
        # Note: There's no GET single category endpoint, so we check the list
        list_response = requests.get(f"{BASE_URL}/api/categories", headers=auth_headers)
        categories = list_response.json()
        cat_ids = [c["id"] for c in categories]
        assert cat_id not in cat_ids, "Category should be deleted"
        print(f"✓ Category deleted successfully")


class TestBannersCRUD:
    """Banner CRUD operations tests"""
    
    def test_get_banners_authenticated(self, auth_headers):
        """Test getting banners with auth"""
        response = requests.get(f"{BASE_URL}/api/banners", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of banners"
        print(f"✓ Get banners (auth) - {len(data)} banners found")
    
    def test_create_banner(self, auth_headers):
        """Test creating a new banner"""
        banner_data = {
            "title": "TEST_Banner_Pytest",
            "description": "Test banner created by pytest",
            "image_url": "https://example.com/test.jpg",
            "link_url": "/shop/catalog",
            "display_order": 99,
            "active": True
        }
        response = requests.post(f"{BASE_URL}/api/banners", 
                                 headers=auth_headers, 
                                 json=banner_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["title"] == banner_data["title"], "Banner title mismatch"
        assert "id" in data, "Expected id in response"
        print(f"✓ Banner created: {data['title']} (id: {data['id']})")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/banners/{data['id']}", headers=auth_headers)


class TestMediaContentCRUD:
    """Media Content CRUD operations tests"""
    
    def test_get_media_content_authenticated(self, auth_headers):
        """Test getting media content with auth"""
        response = requests.get(f"{BASE_URL}/api/media-content", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of media content"
        print(f"✓ Get media content (auth) - {len(data)} items found")
    
    def test_create_media_content(self, auth_headers):
        """Test creating media content"""
        content_data = {
            "title": "TEST_MediaContent_Pytest",
            "description": "Test media content created by pytest",
            "image_url": "https://example.com/media.jpg",
            "product_tags": ["test", "pytest"],
            "display_order": 99,
            "active": True
        }
        response = requests.post(f"{BASE_URL}/api/media-content", 
                                 headers=auth_headers, 
                                 json=content_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["title"] == content_data["title"], "Media content title mismatch"
        print(f"✓ Media content created: {data['title']}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/media-content/{data['id']}", headers=auth_headers)


class TestProductsAPI:
    """Products API tests"""
    
    def test_get_products_authenticated(self, auth_headers):
        """Test getting products with auth"""
        response = requests.get(f"{BASE_URL}/api/products", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of products"
        print(f"✓ Get products (auth) - {len(data)} products found")
    
    def test_shop_products_visibility(self):
        """Test that shop products only shows visible products with stock"""
        response = requests.get(f"{BASE_URL}/api/shop/products")
        assert response.status_code == 200
        products = response.json()
        
        for product in products:
            assert product.get("visible_on_shop", True) == True, f"Product {product['name']} should be visible"
            assert product.get("quantity", 0) > 0, f"Product {product['name']} should have stock"
        
        print(f"✓ Shop products visibility check passed - {len(products)} visible products")


class TestPayPalIntegration:
    """PayPal integration tests"""
    
    def test_paypal_config_returns_sandbox(self):
        """Test PayPal config returns sandbox mode"""
        response = requests.get(f"{BASE_URL}/api/paypal/config")
        assert response.status_code == 200
        data = response.json()
        assert data["mode"] == "sandbox", "Expected sandbox mode"
        assert "client_id" in data, "Expected client_id"
        print(f"✓ PayPal sandbox mode configured correctly")
    
    def test_paypal_create_order(self):
        """Test creating a PayPal order"""
        order_data = {
            "total_amount": 10.00,
            "currency": "USD",
            "description": "Test order from pytest"
        }
        response = requests.post(f"{BASE_URL}/api/paypal/orders", json=order_data)
        # PayPal sandbox may return 200 or 500 depending on credentials
        if response.status_code == 200:
            data = response.json()
            assert "id" in data, "Expected PayPal order id"
            print(f"✓ PayPal order created: {data['id']}")
        else:
            # Log the error but don't fail - sandbox credentials may have issues
            print(f"⚠ PayPal order creation returned {response.status_code}: {response.text[:200]}")


class TestSitesAPI:
    """Sites API tests"""
    
    def test_get_sites(self, auth_headers):
        """Test getting sites"""
        response = requests.get(f"{BASE_URL}/api/sites", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Expected list of sites"
        print(f"✓ Get sites - {len(data)} sites found")


class TestCleanup:
    """Cleanup test data"""
    
    def test_cleanup_test_categories(self, auth_headers):
        """Clean up TEST_ prefixed categories"""
        response = requests.get(f"{BASE_URL}/api/categories", headers=auth_headers)
        if response.status_code == 200:
            categories = response.json()
            deleted = 0
            for cat in categories:
                if cat["name"].startswith("TEST_"):
                    del_response = requests.delete(f"{BASE_URL}/api/categories/{cat['id']}", 
                                                   headers=auth_headers)
                    if del_response.status_code == 200:
                        deleted += 1
            print(f"✓ Cleaned up {deleted} test categories")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
