from datetime import datetime

VALID_PRIORITIES = ["Low", "Medium", "High", "Critical"]
VALID_STATUSES = ["Open", "In Progress", "In Review", "Completed"]

def validate_workitem(data, is_update=False):
    """
    Validates work item input data.
    If is_update=True, performs partial validation.
    
    Returns: (is_valid, error_message_or_cleaned_data)
    """
    cleaned = {}
    
    if not is_update:
        # Check required fields for creation
        required_fields = ["title", "owner"]
        for field in required_fields:
            if field not in data or not data[field] or not str(data[field]).strip():
                return False, f"Field '{field}' is required and cannot be empty."
        
        cleaned["title"] = str(data["title"]).strip()
        cleaned["owner"] = str(data["owner"]).strip()
        
        # Priority validation & default
        priority = data.get("priority", "Medium")
        if priority not in VALID_PRIORITIES:
            return False, f"Priority must be one of {VALID_PRIORITIES}."
        cleaned["priority"] = priority
        
        # Status validation & default
        status = data.get("status", "Open")
        if status not in VALID_STATUSES:
            return False, f"Status must be one of {VALID_STATUSES}."
        cleaned["status"] = status
        
        # Optional fields
        cleaned["description"] = str(data.get("description", "")).strip()
        cleaned["assignee"] = str(data.get("assignee", "")).strip()
        
        # Timestamps
        now = datetime.utcnow()
        cleaned["created_at"] = now
        cleaned["updated_at"] = now
        
        if cleaned["status"] == "Completed":
            cleaned["completed_at"] = now
            
    else:
        # Partial validation for updates
        if "title" in data:
            if not data["title"] or not str(data["title"]).strip():
                return False, "Title cannot be empty."
            cleaned["title"] = str(data["title"]).strip()
            
        if "owner" in data:
            if not data["owner"] or not str(data["owner"]).strip():
                return False, "Owner cannot be empty."
            cleaned["owner"] = str(data["owner"]).strip()
            
        if "priority" in data:
            if data["priority"] not in VALID_PRIORITIES:
                return False, f"Priority must be one of {VALID_PRIORITIES}."
            cleaned["priority"] = data["priority"]
            
        if "status" in data:
            if data["status"] not in VALID_STATUSES:
                return False, f"Status must be one of {VALID_STATUSES}."
            cleaned["status"] = data["status"]
            if data["status"] == "Completed":
                cleaned["completed_at"] = datetime.utcnow()
            else:
                # If changing status back from completed, remove completion timestamp
                cleaned["completed_at"] = None
                
        if "description" in data:
            cleaned["description"] = str(data["description"]).strip()
            
        if "assignee" in data:
            cleaned["assignee"] = str(data["assignee"]).strip()
            
        cleaned["updated_at"] = datetime.utcnow()
        
    return True, cleaned