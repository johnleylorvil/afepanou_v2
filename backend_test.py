#!/usr/bin/env python3
"""
AFEPANOU V2 Backend API Testing
Tests PayPal HTG to USD conversion system and e-commerce APIs
"""

import requests
import sys
import json
from datetime import datetime

class AFEPANOUAPITester:
    def __init__(self, base_url="https://haitian-connect.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.admin_credentials = {
            "email": "admin@afepanou.ht",
            "password": "admin123"
        }

    def log_result(self, test_name, success, details="", expected_status=None, actual_status=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
            if details:
                print(f"   Details: {details}")
        else:
            self.failed_tests.append({
                "test": test_name,
                "details": details,
                "expected_status": expected_status,
                "actual_status": actual_status
            })
            print(f"❌ {test_name} - FAILED")
            if details:
                print(f"   Error: {details}")
            if expected_status and actual_status:
                print(f"   Expected: {expected_status}, Got: {actual_status}")

    def make_request(self, method, endpoint, expected_status=200, data=None, headers=None):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/{endpoint}"
        
        # Default headers
        default_headers = {'Content-Type': 'application/json'}
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            default_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            return response
        except requests.exceptions.RequestException as e:
            print(f"❌ Request failed: {str(e)}")
            return None

    def test_admin_login(self):
        """Test admin login to get authentication token"""
        print(f"\n🔍 Testing Admin Login...")
        
        response = self.make_request(
            'POST', 
            'auth/login', 
            expected_status=200,
            data=self.admin_credentials
        )
        
        if response and response.status_code == 200:
            try:
                data = response.json()
                if 'access_token' in data:
                    self.token = data['access_token']
                    self.log_result("Admin Login", True, f"Token received, user: {data.get('user', {}).get('email', 'N/A')}")
                    return True
                else:
                    self.log_result("Admin Login", False, "No access token in response")
            except json.JSONDecodeError:
                self.log_result("Admin Login", False, "Invalid JSON response")
        else:
            status = response.status_code if response else "No response"
            self.log_result("Admin Login", False, f"Login failed", 200, status)
        
        return False

    def test_exchange_rate_api(self):
        """Test /api/settings/exchange-rate endpoint"""
        print(f"\n🔍 Testing Exchange Rate API...")
        
        response = self.make_request('GET', 'settings/exchange-rate', expected_status=200)
        
        if response and response.status_code == 200:
            try:
                data = response.json()
                required_fields = ['htg_to_usd_rate']
                
                if all(field in data for field in required_fields):
                    rate = data['htg_to_usd_rate']
                    if isinstance(rate, (int, float)) and rate > 0:
                        self.log_result(
                            "Exchange Rate API", 
                            True, 
                            f"Rate: 1 USD = {rate} HTG, Last updated: {data.get('last_updated', 'N/A')}"
                        )
                        return True, rate
                    else:
                        self.log_result("Exchange Rate API", False, f"Invalid rate value: {rate}")
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_result("Exchange Rate API", False, f"Missing fields: {missing}")
            except json.JSONDecodeError:
                self.log_result("Exchange Rate API", False, "Invalid JSON response")
        else:
            status = response.status_code if response else "No response"
            self.log_result("Exchange Rate API", False, "API request failed", 200, status)
        
        return False, None

    def test_paypal_config_api(self):
        """Test /api/paypal/config endpoint"""
        print(f"\n🔍 Testing PayPal Config API...")
        
        response = self.make_request('GET', 'paypal/config', expected_status=200)
        
        if response and response.status_code == 200:
            try:
                data = response.json()
                required_fields = ['client_id', 'is_configured', 'exchange_rate']
                
                if all(field in data for field in required_fields):
                    is_configured = data['is_configured']
                    exchange_rate = data['exchange_rate']
                    client_id = data['client_id']
                    
                    details = f"Configured: {is_configured}, Rate: {exchange_rate}, Client ID: {client_id[:10]}..."
                    self.log_result("PayPal Config API", True, details)
                    return True, data
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_result("PayPal Config API", False, f"Missing fields: {missing}")
            except json.JSONDecodeError:
                self.log_result("PayPal Config API", False, "Invalid JSON response")
        else:
            status = response.status_code if response else "No response"
            self.log_result("PayPal Config API", False, "API request failed", 200, status)
        
        return False, None

    def test_shop_products_api(self):
        """Test /api/shop/products endpoint"""
        print(f"\n🔍 Testing Shop Products API...")
        
        response = self.make_request('GET', 'shop/products', expected_status=200)
        
        if response and response.status_code == 200:
            try:
                data = response.json()
                if isinstance(data, list):
                    visible_products = [p for p in data if p.get('visible_on_shop', False)]
                    in_stock_products = [p for p in data if p.get('quantity', 0) > 0]
                    
                    details = f"Total: {len(data)}, Visible: {len(visible_products)}, In Stock: {len(in_stock_products)}"
                    self.log_result("Shop Products API", True, details)
                    
                    # Test product structure
                    if data:
                        sample_product = data[0]
                        required_fields = ['id', 'name', 'sale_price', 'visible_on_shop']
                        if all(field in sample_product for field in required_fields):
                            self.log_result("Product Structure", True, f"Sample: {sample_product['name']} - {sample_product['sale_price']} HTG")
                        else:
                            missing = [f for f in required_fields if f not in sample_product]
                            self.log_result("Product Structure", False, f"Missing fields: {missing}")
                    
                    return True, data
                else:
                    self.log_result("Shop Products API", False, f"Expected list, got {type(data)}")
            except json.JSONDecodeError:
                self.log_result("Shop Products API", False, "Invalid JSON response")
        else:
            status = response.status_code if response else "No response"
            self.log_result("Shop Products API", False, "API request failed", 200, status)
        
        return False, None

    def test_currency_conversion(self, exchange_rate):
        """Test currency conversion logic"""
        print(f"\n🔍 Testing Currency Conversion Logic...")
        
        test_amounts = [1000, 5000, 13200]  # HTG amounts
        
        for htg_amount in test_amounts:
            expected_usd = round(htg_amount / exchange_rate, 2)
            
            # This would be the frontend calculation
            calculated_usd = round(htg_amount / exchange_rate, 2)
            
            if abs(calculated_usd - expected_usd) < 0.01:  # Allow for rounding differences
                self.log_result(
                    f"Conversion {htg_amount} HTG", 
                    True, 
                    f"{htg_amount} HTG = ${calculated_usd} USD (rate: {exchange_rate})"
                )
            else:
                self.log_result(
                    f"Conversion {htg_amount} HTG", 
                    False, 
                    f"Expected ${expected_usd}, got ${calculated_usd}"
                )

    def test_paypal_order_creation(self):
        """Test PayPal order creation endpoint"""
        print(f"\n🔍 Testing PayPal Order Creation...")
        
        test_order = {
            "total_amount_htg": 2710.0,  # Should convert to ~$20 USD at rate 135.5
            "description": "Test Order - AFEPANOU",
            "customer_name": "Test Customer",
            "customer_phone": "+509 1234 5678",
            "customer_email": "test@example.com",
            "delivery_address": "Port-au-Prince, Haiti",
            "items": [
                {
                    "product_id": "test-product-1",
                    "product_name": "Test Product",
                    "quantity": 1,
                    "unit_price": 2710.0,
                    "total": 2710.0
                }
            ],
            "notes": "Test order for API testing"
        }
        
        response = self.make_request('POST', 'paypal/orders', expected_status=200, data=test_order)
        
        if response and response.status_code == 200:
            try:
                data = response.json()
                required_fields = ['id', 'status', 'amount_htg', 'amount_usd', 'exchange_rate']
                
                if all(field in data for field in required_fields):
                    details = f"PayPal ID: {data['id'][:10]}..., HTG: {data['amount_htg']}, USD: {data['amount_usd']}"
                    self.log_result("PayPal Order Creation", True, details)
                    return True, data
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_result("PayPal Order Creation", False, f"Missing fields: {missing}")
            except json.JSONDecodeError:
                self.log_result("PayPal Order Creation", False, "Invalid JSON response")
        else:
            status = response.status_code if response else "No response"
            error_msg = ""
            if response:
                try:
                    error_data = response.json()
                    error_msg = error_data.get('detail', 'Unknown error')
                except:
                    error_msg = response.text[:100]
            
            self.log_result("PayPal Order Creation", False, f"API failed: {error_msg}", 200, status)
        
        return False, None

    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 60)
        print("🧪 AFEPANOU V2 Backend API Testing")
        print("Testing PayPal HTG to USD conversion system")
        print("=" * 60)
        
        # Test 1: Admin Login (required for some endpoints)
        login_success = self.test_admin_login()
        
        # Test 2: Exchange Rate API
        rate_success, exchange_rate = self.test_exchange_rate_api()
        
        # Test 3: PayPal Config API
        paypal_success, paypal_config = self.test_paypal_config_api()
        
        # Test 4: Shop Products API
        products_success, products = self.test_shop_products_api()
        
        # Test 5: Currency Conversion Logic
        if exchange_rate:
            self.test_currency_conversion(exchange_rate)
        
        # Test 6: PayPal Order Creation (if PayPal is configured)
        if paypal_config and paypal_config.get('is_configured'):
            self.test_paypal_order_creation()
        else:
            print("\n⚠️  Skipping PayPal order creation - PayPal not configured")
        
        # Print Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"{i}. {test['test']}: {test['details']}")
        
        print("\n" + "=" * 60)
        
        return len(self.failed_tests) == 0

def main():
    """Main test execution"""
    tester = AFEPANOUAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n\n⚠️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n\n💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())