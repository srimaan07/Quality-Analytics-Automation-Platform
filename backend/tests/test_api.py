import unittest
import json
import sys
import os

# Adjust path to import backend modules correctly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from bson import ObjectId
from app import app
from config.database import work_items_collection

class TestWorkItemAPI(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
        self.created_ids = []

    def tearDown(self):
        # Clean up test data
        for item_id in self.created_ids:
            try:
                work_items_collection.delete_one({"_id": ObjectId(item_id)})
            except Exception:
                pass

    def test_create_workitem_valid(self):
        payload = {
            "title": "Database connection drop issue",
            "owner": "Srimaan",
            "priority": "High",
            "status": "Open",
            "description": "Database times out during batch operations",
            "assignee": "Alex"
        }
        response = self.app.post('/workitems', 
                                 data=json.dumps(payload),
                                 content_type='application/json')
        data = json.loads(response.data.decode())
        
        self.assertEqual(response.status_code, 201)
        self.assertTrue(data["success"])
        self.assertEqual(data["data"]["title"], "Database connection drop issue")
        self.assertEqual(data["data"]["priority"], "High")
        self.assertEqual(data["data"]["status"], "Open")
        # Under our rule fallback, "database" keyword flags "Medium" risk, but High priority overrides it to High Risk.
        self.assertEqual(data["data"]["risk_level"], "High")
        self.assertIn("due_at", data["data"])
        self.assertIn("sla_status", data["data"])
        
        self.created_ids.append(data["data"]["_id"])

    def test_create_workitem_invalid(self):
        # Missing required fields
        payload = {
            "owner": "Srimaan",
            "priority": "High"
        }
        response = self.app.post('/workitems', 
                                 data=json.dumps(payload),
                                 content_type='application/json')
        data = json.loads(response.data.decode())
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data["success"])
        self.assertIn("required", data["message"])

    def test_get_all_workitems(self):
        response = self.app.get('/workitems')
        data = json.loads(response.data.decode())
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["success"])
        self.assertIn("data", data)
        self.assertIn("count", data)

    def test_get_workitem_by_id(self):
        payload = {
            "title": "Simple UI typo on header",
            "owner": "Srimaan",
            "priority": "Low",
            "status": "Open"
        }
        res = self.app.post('/workitems', 
                            data=json.dumps(payload),
                            content_type='application/json')
        created_data = json.loads(res.data.decode())
        item_id = created_data["data"]["_id"]
        self.created_ids.append(item_id)
        
        response = self.app.get(f'/workitems/{item_id}')
        data = json.loads(response.data.decode())
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["success"])
        self.assertEqual(data["data"]["_id"], item_id)
        self.assertEqual(data["data"]["title"], "Simple UI typo on header")

    def test_get_workitem_invalid_id(self):
        response = self.app.get('/workitems/invalid-object-id')
        data = json.loads(response.data.decode())
        self.assertEqual(response.status_code, 404)
        self.assertFalse(data["success"])

    def test_update_workitem_valid(self):
        payload = {
            "title": "Performance Lag in main thread",
            "owner": "Srimaan",
            "priority": "Medium",
            "status": "Open"
        }
        res = self.app.post('/workitems', 
                            data=json.dumps(payload),
                            content_type='application/json')
        created_data = json.loads(res.data.decode())
        item_id = created_data["data"]["_id"]
        self.created_ids.append(item_id)
        
        update_payload = {
            "status": "In Progress"
        }
        response = self.app.put(f'/workitems/{item_id}',
                                data=json.dumps(update_payload),
                                content_type='application/json')
        data = json.loads(response.data.decode())
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["success"])
        
        get_res = self.app.get(f'/workitems/{item_id}')
        get_data = json.loads(get_res.data.decode())
        self.assertEqual(get_data["data"]["status"], "In Progress")

    def test_update_workitem_no_op(self):
        payload = {
            "title": "Static Test Element",
            "owner": "Srimaan",
            "priority": "Low",
            "status": "Open"
        }
        res = self.app.post('/workitems', 
                            data=json.dumps(payload),
                            content_type='application/json')
        created_data = json.loads(res.data.decode())
        item_id = created_data["data"]["_id"]
        self.created_ids.append(item_id)
        
        update_payload = {
            "status": "Open"
        }
        response = self.app.put(f'/workitems/{item_id}',
                                data=json.dumps(update_payload),
                                content_type='application/json')
        data = json.loads(response.data.decode())
        
        # Verify fix: no-op updates should return 200 success
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["success"])

    def test_delete_workitem(self):
        payload = {
            "title": "Temp Item to Delete",
            "owner": "Srimaan",
            "priority": "Low",
            "status": "Open"
        }
        res = self.app.post('/workitems', 
                            data=json.dumps(payload),
                            content_type='application/json')
        created_data = json.loads(res.data.decode())
        item_id = created_data["data"]["_id"]
        
        response = self.app.delete(f'/workitems/{item_id}')
        data = json.loads(response.data.decode())
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["success"])
        
        get_res = self.app.get(f'/workitems/{item_id}')
        self.assertEqual(get_res.status_code, 404)

    def test_get_analytics(self):
        response = self.app.get('/workitems/analytics')
        data = json.loads(response.data.decode())
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data["success"])
        self.assertIn("total_count", data["data"])
        self.assertIn("status_distribution", data["data"])
        self.assertIn("sla_distribution", data["data"])

if __name__ == '__main__':
    unittest.main()
