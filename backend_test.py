import requests
import sys
import json
from datetime import datetime, timezone, timedelta
import subprocess
import time

class FarmDesignAPITester:
    def __init__(self, base_url="https://foodforest-planner.preview.emergentagent.com"):
        self.base_url = base_url
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
        else:
            print(f"❌ {test_name} - FAILED: {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })

    def create_test_user_session(self):
        """Create test user and session in MongoDB using auth playbook"""
        try:
            timestamp = int(time.time() * 1000)
            user_id = f"test-user-{timestamp}"
            session_token = f"test_session_{timestamp}"
            
            # MongoDB command to create test user and session
            mongo_cmd = f'''
            mongosh --eval "
            use('test_database');
            var userId = '{user_id}';
            var sessionToken = '{session_token}';
            db.users.insertOne({{
              user_id: userId,
              email: 'test.user.{timestamp}@example.com',
              name: 'Test User {timestamp}',
              picture: 'https://via.placeholder.com/150',
              created_at: new Date()
            }});
            db.user_sessions.insertOne({{
              user_id: userId,
              session_token: sessionToken,
              expires_at: new Date(Date.now() + 7*24*60*60*1000),
              created_at: new Date()
            }});
            print('SUCCESS: Test user and session created');
            "
            '''
            
            result = subprocess.run(mongo_cmd, shell=True, capture_output=True, text=True)
            
            if "SUCCESS" in result.stdout:
                self.user_id = user_id
                self.session_token = session_token
                self.log_result("Create Test User & Session", True, f"User ID: {user_id}")
                return True
            else:
                self.log_result("Create Test User & Session", False, f"MongoDB error: {result.stderr}")
                return False
                
        except Exception as e:
            self.log_result("Create Test User & Session", False, str(e))
            return False

    def test_auth_me(self):
        """Test /api/auth/me endpoint"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.get(f"{self.base_url}/api/auth/me", headers=headers, timeout=10)
            
            if response.status_code == 200:
                user_data = response.json()
                if user_data.get('user_id') == self.user_id:
                    self.log_result("Auth Me Endpoint", True, f"User: {user_data.get('name')}")
                    return True
                else:
                    self.log_result("Auth Me Endpoint", False, "User ID mismatch")
                    return False
            else:
                self.log_result("Auth Me Endpoint", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Auth Me Endpoint", False, str(e))
            return False

    def test_create_design(self):
        """Test creating a new design"""
        try:
            headers = {
                'Authorization': f'Bearer {self.session_token}',
                'Content-Type': 'application/json'
            }
            
            design_data = {
                "name": f"Test Farm Design {int(time.time())}",
                "canvas_data": {
                    "plants": [],
                    "grid_size": 1,
                    "zoom": 1,
                    "pan": {"x": 0, "y": 0}
                }
            }
            
            response = requests.post(
                f"{self.base_url}/api/designs", 
                headers=headers, 
                json=design_data,
                timeout=10
            )
            
            if response.status_code == 200:
                design = response.json()
                self.design_id = design.get('design_id')
                self.log_result("Create Design", True, f"Design ID: {self.design_id}")
                return design
            else:
                self.log_result("Create Design", False, f"Status: {response.status_code}, Response: {response.text}")
                return None
                
        except Exception as e:
            self.log_result("Create Design", False, str(e))
            return None

    def test_get_designs(self):
        """Test getting user's designs"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.get(f"{self.base_url}/api/designs", headers=headers, timeout=10)
            
            if response.status_code == 200:
                designs = response.json()
                self.log_result("Get Designs", True, f"Found {len(designs)} designs")
                return designs
            else:
                self.log_result("Get Designs", False, f"Status: {response.status_code}")
                return []
                
        except Exception as e:
            self.log_result("Get Designs", False, str(e))
            return []

    def test_get_design_by_id(self, design_id):
        """Test getting specific design"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.get(f"{self.base_url}/api/designs/{design_id}", headers=headers, timeout=10)
            
            if response.status_code == 200:
                design = response.json()
                self.log_result("Get Design by ID", True, f"Design: {design.get('name')}")
                return design
            else:
                self.log_result("Get Design by ID", False, f"Status: {response.status_code}")
                return None
                
        except Exception as e:
            self.log_result("Get Design by ID", False, str(e))
            return None

    def test_update_design(self, design_id):
        """Test updating design with canvas data"""
        try:
            headers = {
                'Authorization': f'Bearer {self.session_token}',
                'Content-Type': 'application/json'
            }
            
            update_data = {
                "canvas_data": {
                    "plants": [
                        {
                            "id": "plant-1",
                            "name": "Mango",
                            "canopy_diameter": 8,
                            "x": 10,
                            "y": 10
                        }
                    ],
                    "grid_size": 1.5,
                    "zoom": 1.2,
                    "pan": {"x": 50, "y": 30}
                }
            }
            
            response = requests.put(
                f"{self.base_url}/api/designs/{design_id}", 
                headers=headers, 
                json=update_data,
                timeout=10
            )
            
            if response.status_code == 200:
                design = response.json()
                plants_count = len(design.get('canvas_data', {}).get('plants', []))
                self.log_result("Update Design", True, f"Updated with {plants_count} plants")
                return design
            else:
                self.log_result("Update Design", False, f"Status: {response.status_code}")
                return None
                
        except Exception as e:
            self.log_result("Update Design", False, str(e))
            return None

    def test_logout(self):
        """Test logout endpoint"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.post(f"{self.base_url}/api/auth/logout", headers=headers, timeout=10)
            
            if response.status_code == 200:
                self.log_result("Logout", True, "Session cleared")
                return True
            else:
                self.log_result("Logout", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Logout", False, str(e))
            return False

    def cleanup_test_data(self):
        """Clean up test data from MongoDB"""
        try:
            mongo_cmd = f'''
            mongosh --eval "
            use('test_database');
            db.users.deleteMany({{email: /test\\.user\\./}});
            db.user_sessions.deleteMany({{session_token: /test_session/}});
            db.designs.deleteMany({{user_id: '{self.user_id}'}});
            print('Test data cleaned up');
            "
            '''
            
            subprocess.run(mongo_cmd, shell=True, capture_output=True, text=True)
            print("🧹 Test data cleaned up")
            
        except Exception as e:
            print(f"⚠️  Cleanup warning: {str(e)}")

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting Farm Design API Tests...")
        print(f"📍 Testing: {self.base_url}")
        print("-" * 60)
        
        # Step 1: Create test user and session
        if not self.create_test_user_session():
            print("❌ Cannot proceed without test user. Exiting.")
            return False
        
        # Step 2: Test authentication
        if not self.test_auth_me():
            print("❌ Authentication failed. Exiting.")
            return False
        
        # Step 3: Test design CRUD operations
        design = self.test_create_design()
        if not design:
            print("❌ Cannot test other operations without creating design.")
            return False
        
        design_id = design.get('design_id')
        
        # Test other operations
        self.test_get_designs()
        self.test_get_design_by_id(design_id)
        self.test_update_design(design_id)
        self.test_logout()
        
        # Cleanup
        self.cleanup_test_data()
        
        # Print summary
        print("-" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed. Check details above.")
            return False

def main():
    tester = FarmDesignAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())