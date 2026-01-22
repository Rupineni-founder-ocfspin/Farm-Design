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

    def test_get_plants(self):
        """Test getting all plants from library"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.get(f"{self.base_url}/api/plants", headers=headers, timeout=10)
            
            if response.status_code == 200:
                plants = response.json()
                if len(plants) >= 31:  # Should have 31 pre-seeded plants
                    self.log_result("Get Plants Library", True, f"Found {len(plants)} plants")
                    return plants
                else:
                    self.log_result("Get Plants Library", False, f"Expected 31+ plants, got {len(plants)}")
                    return []
            else:
                self.log_result("Get Plants Library", False, f"Status: {response.status_code}")
                return []
                
        except Exception as e:
            self.log_result("Get Plants Library", False, str(e))
            return []

    def test_plant_search(self):
        """Test plant search functionality"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            
            # Test search by English name
            response = requests.get(f"{self.base_url}/api/plants?search=mango", headers=headers, timeout=10)
            if response.status_code == 200:
                plants = response.json()
                mango_found = any(p['name'].lower() == 'mango' for p in plants)
                if mango_found:
                    self.log_result("Plant Search (English)", True, f"Found mango in {len(plants)} results")
                else:
                    self.log_result("Plant Search (English)", False, "Mango not found in search")
            else:
                self.log_result("Plant Search (English)", False, f"Status: {response.status_code}")
            
            # Test search by scientific name
            response = requests.get(f"{self.base_url}/api/plants?search=Mangifera", headers=headers, timeout=10)
            if response.status_code == 200:
                plants = response.json()
                scientific_found = any('Mangifera' in p['scientific_name'] for p in plants)
                if scientific_found:
                    self.log_result("Plant Search (Scientific)", True, f"Found Mangifera in {len(plants)} results")
                else:
                    self.log_result("Plant Search (Scientific)", False, "Mangifera not found in search")
            else:
                self.log_result("Plant Search (Scientific)", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_result("Plant Search", False, str(e))

    def test_plant_filters(self):
        """Test plant filtering by type"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            
            # Test filter by fruit trees
            response = requests.get(f"{self.base_url}/api/plants?plant_type=fruit_tree", headers=headers, timeout=10)
            if response.status_code == 200:
                plants = response.json()
                all_fruit_trees = all(p['plant_type'] == 'fruit_tree' for p in plants)
                if all_fruit_trees and len(plants) >= 9:  # Should have 9 fruit trees
                    self.log_result("Plant Filter (Fruit Trees)", True, f"Found {len(plants)} fruit trees")
                else:
                    self.log_result("Plant Filter (Fruit Trees)", False, f"Expected 9+ fruit trees, got {len(plants)}")
            else:
                self.log_result("Plant Filter (Fruit Trees)", False, f"Status: {response.status_code}")
            
            # Test filter by shrubs
            response = requests.get(f"{self.base_url}/api/plants?plant_type=shrub", headers=headers, timeout=10)
            if response.status_code == 200:
                plants = response.json()
                all_shrubs = all(p['plant_type'] == 'shrub' for p in plants)
                if all_shrubs and len(plants) >= 6:  # Should have 6 shrubs
                    self.log_result("Plant Filter (Shrubs)", True, f"Found {len(plants)} shrubs")
                else:
                    self.log_result("Plant Filter (Shrubs)", False, f"Expected 6+ shrubs, got {len(plants)}")
            else:
                self.log_result("Plant Filter (Shrubs)", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_result("Plant Filters", False, str(e))

    def test_create_custom_plant(self):
        """Test creating a custom plant"""
        try:
            headers = {
                'Authorization': f'Bearer {self.session_token}',
                'Content-Type': 'application/json'
            }
            
            custom_plant_data = {
                "name": f"Test Custom Plant {int(time.time())}",
                "scientific_name": "Testicus customicus",
                "local_names": {"telugu": "టెస్ట్ మొక్క", "hindi": "परीक्षण पौधा"},
                "canopy_diameter": 4.0,
                "recommended_spacing": 5.0,
                "water_needs": "moderate",
                "sun_needs": "full_sun",
                "function_tags": ["test", "custom"],
                "thriving_zones": ["11b"],
                "plant_type": "shrub",
                "description": "A test custom plant for API testing"
            }
            
            response = requests.post(
                f"{self.base_url}/api/plants", 
                headers=headers, 
                json=custom_plant_data,
                timeout=10
            )
            
            if response.status_code == 200:
                plant = response.json()
                self.custom_plant_id = plant.get('plant_id')
                if plant.get('is_custom') and plant.get('user_id') == self.user_id:
                    self.log_result("Create Custom Plant", True, f"Plant ID: {self.custom_plant_id}")
                    return plant
                else:
                    self.log_result("Create Custom Plant", False, "Custom plant not properly marked or assigned")
                    return None
            else:
                self.log_result("Create Custom Plant", False, f"Status: {response.status_code}, Response: {response.text}")
                return None
                
        except Exception as e:
            self.log_result("Create Custom Plant", False, str(e))
            return None

    def test_get_plant_by_id(self, plant_id):
        """Test getting specific plant details"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.get(f"{self.base_url}/api/plants/{plant_id}", headers=headers, timeout=10)
            
            if response.status_code == 200:
                plant = response.json()
                self.log_result("Get Plant by ID", True, f"Plant: {plant.get('name')}")
                return plant
            else:
                self.log_result("Get Plant by ID", False, f"Status: {response.status_code}")
                return None
                
        except Exception as e:
            self.log_result("Get Plant by ID", False, str(e))
            return None

    def test_custom_plant_visibility(self):
        """Test that custom plants are only visible to their creator"""
        try:
            headers = {'Authorization': f'Bearer {self.session_token}'}
            response = requests.get(f"{self.base_url}/api/plants", headers=headers, timeout=10)
            
            if response.status_code == 200:
                plants = response.json()
                custom_plants = [p for p in plants if p.get('is_custom')]
                user_custom_plants = [p for p in custom_plants if p.get('user_id') == self.user_id]
                
                if len(custom_plants) == len(user_custom_plants):
                    self.log_result("Custom Plant Visibility", True, f"Found {len(custom_plants)} custom plants for user")
                    return True
                else:
                    self.log_result("Custom Plant Visibility", False, "Found custom plants from other users")
                    return False
            else:
                self.log_result("Custom Plant Visibility", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Custom Plant Visibility", False, str(e))
            return False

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
            db.plants.deleteMany({{user_id: '{self.user_id}', is_custom: true}});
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
        
        # Step 3: Test plant library functionality
        plants = self.test_get_plants()
        if not plants:
            print("❌ Plant library not working. Continuing with other tests.")
        
        self.test_plant_search()
        self.test_plant_filters()
        
        # Test custom plant creation
        custom_plant = self.test_create_custom_plant()
        if custom_plant:
            self.test_get_plant_by_id(custom_plant.get('plant_id'))
            self.test_custom_plant_visibility()
        
        # Step 4: Test design CRUD operations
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