#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class OCFSpinAPITester:
    def __init__(self, base_url="https://crop-guardian-27.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "status": "PASSED" if success else "FAILED",
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"

            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {"status": "success"}
            return {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("\n" + "="*50)
        print("TESTING HEALTH ENDPOINTS")
        print("="*50)
        
        self.run_test("Root Endpoint", "GET", "", 200)
        self.run_test("Health Check", "GET", "health", 200)

    def test_subscription_plans(self):
        """Test subscription plans endpoint"""
        print("\n" + "="*50)
        print("TESTING SUBSCRIPTION PLANS")
        print("="*50)
        
        plans = self.run_test("Get Subscription Plans", "GET", "subscriptions/plans", 200)
        
        if plans:
            # Verify plan structure
            if 'group_classes' in plans and 'carbon_credits' in plans:
                self.log_test("Plans Structure Validation", True, "Both plans present")
            else:
                self.log_test("Plans Structure Validation", False, "Missing plan types")

    def test_spin_endpoints(self):
        """Test SPIN knowledge endpoints"""
        print("\n" + "="*50)
        print("TESTING SPIN KNOWLEDGE ENDPOINTS")
        print("="*50)
        
        # Test all SPIN endpoints
        seeds = self.run_test("Get Seeds Data", "GET", "spin/seeds", 200)
        pests = self.run_test("Get Pests Data", "GET", "spin/pests", 200)
        infections = self.run_test("Get Infections Data", "GET", "spin/infections", 200)
        nutrients = self.run_test("Get Nutrients Data", "GET", "spin/nutrients", 200)
        
        # Validate data structure
        if seeds and isinstance(seeds, list) and len(seeds) > 0:
            self.log_test("Seeds Data Validation", True, f"Found {len(seeds)} seed types")
        else:
            self.log_test("Seeds Data Validation", False, "Invalid seeds data")
            
        if pests and isinstance(pests, list) and len(pests) > 0:
            self.log_test("Pests Data Validation", True, f"Found {len(pests)} pest types")
        else:
            self.log_test("Pests Data Validation", False, "Invalid pests data")
            
        if infections and isinstance(infections, list) and len(infections) > 0:
            self.log_test("Infections Data Validation", True, f"Found {len(infections)} infection types")
        else:
            self.log_test("Infections Data Validation", False, "Invalid infections data")
            
        if nutrients and 'deficiencies' in nutrients and len(nutrients['deficiencies']) > 0:
            self.log_test("Nutrients Data Validation", True, f"Found {len(nutrients['deficiencies'])} nutrient deficiencies")
        else:
            self.log_test("Nutrients Data Validation", False, "Invalid nutrients data")

    def test_auth_flow(self):
        """Test authentication flow"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION FLOW")
        print("="*50)
        
        # Test registration
        test_mobile = f"9876543{datetime.now().strftime('%H%M')}"  # Unique mobile
        test_data = {
            "name": "Test Farmer",
            "mobile": test_mobile,
            "password": "testpass123",
            "bank_details": {
                "account_number": "1234567890",
                "ifsc_code": "SBIN0001234",
                "account_holder_name": "Test Farmer"
            },
            "land_details": [
                {
                    "survey_number": "123/A",
                    "extent_acres": 2.5,
                    "land_type": "dry"
                }
            ],
            "previous_crops": [
                {
                    "category": "grains",
                    "crop_name": "Rice",
                    "farming_method": "organic"
                }
            ]
        }
        
        register_response = self.run_test("Farmer Registration", "POST", "auth/register", 200, test_data)
        
        if register_response and 'token' in register_response:
            self.token = register_response['token']
            self.log_test("Registration Token Received", True, "Token extracted successfully")
            
            # Test login with same credentials
            login_data = {
                "mobile": test_mobile,
                "password": "testpass123"
            }
            login_response = self.run_test("Farmer Login", "POST", "auth/login", 200, login_data)
            
            if login_response and 'token' in login_response:
                self.log_test("Login Token Received", True, "Login successful")
            else:
                self.log_test("Login Token Received", False, "No token in login response")
        else:
            self.log_test("Registration Token Received", False, "No token in registration response")

    def test_protected_endpoints(self):
        """Test protected endpoints that require authentication"""
        if not self.token:
            print("\n⚠️  Skipping protected endpoint tests - No authentication token")
            return
            
        print("\n" + "="*50)
        print("TESTING PROTECTED ENDPOINTS")
        print("="*50)
        
        # Test profile endpoints
        self.run_test("Get Farmer Profile", "GET", "farmers/profile", 200)
        
        # Test subscription creation (demo mode)
        order_data = {"plan_type": "group_classes"}
        order_response = self.run_test("Create Subscription Order", "POST", "subscriptions/create-order", 200, order_data)
        
        if order_response and 'order_id' in order_response:
            # Test payment verification (demo mode)
            verify_data = {
                "razorpay_order_id": order_response['order_id'],
                "razorpay_payment_id": f"pay_demo_{datetime.now().strftime('%H%M%S')}",
                "razorpay_signature": "demo_signature"
            }
            self.run_test("Verify Payment (Demo)", "POST", "subscriptions/verify-payment", 200, verify_data)
        
        # Test consultation request
        consultation_data = {
            "crop_type": "Rice",
            "extent_acres": 2.5,
            "issue_description": "Yellowing of leaves observed",
            "preferred_language": "en"
        }
        self.run_test("Create Consultation Request", "POST", "consultation/request", 200, consultation_data)
        
        # Test getting consultation requests
        self.run_test("Get Consultation Requests", "GET", "consultation/requests", 200)
        
        # Test diagnosis history
        self.run_test("Get Diagnosis History", "GET", "diagnosis/history", 200)

    def test_error_cases(self):
        """Test error handling"""
        print("\n" + "="*50)
        print("TESTING ERROR CASES")
        print("="*50)
        
        # Test duplicate registration
        duplicate_data = {
            "name": "Test Farmer 2",
            "mobile": "9876543210",  # Use a common number that might exist
            "password": "testpass123"
        }
        self.run_test("Duplicate Registration", "POST", "auth/register", 400, duplicate_data)
        
        # Test invalid login
        invalid_login = {
            "mobile": "0000000000",
            "password": "wrongpass"
        }
        self.run_test("Invalid Login", "POST", "auth/login", 401, invalid_login)
        
        # Test protected endpoint without token
        old_token = self.token
        self.token = None
        self.run_test("Protected Endpoint Without Auth", "GET", "farmers/profile", 401)
        self.token = old_token

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting OCF-SPIN API Tests")
        print(f"📍 Base URL: {self.base_url}")
        print("="*70)
        
        try:
            self.test_health_check()
            self.test_subscription_plans()
            self.test_spin_endpoints()
            self.test_auth_flow()
            self.test_protected_endpoints()
            self.test_error_cases()
            
        except Exception as e:
            print(f"\n💥 Test suite failed with exception: {str(e)}")
        
        # Print summary
        print("\n" + "="*70)
        print("📊 TEST SUMMARY")
        print("="*70)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        # Save detailed results
        with open('/app/test_reports/backend_test_results.json', 'w') as f:
            json.dump({
                "summary": {
                    "total_tests": self.tests_run,
                    "passed": self.tests_passed,
                    "failed": self.tests_run - self.tests_passed,
                    "success_rate": (self.tests_passed/self.tests_run*100) if self.tests_run > 0 else 0
                },
                "test_results": self.test_results,
                "timestamp": datetime.now().isoformat()
            }, f, indent=2)
        
        return self.tests_passed == self.tests_run

def main():
    tester = OCFSpinAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())