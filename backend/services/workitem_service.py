from config.database import work_items_collection
from bson import ObjectId
from bson.errors import InvalidId
from datetime import datetime
from services.sla_service import calculate_due_date, check_sla_status
from services.llm_service import classify_risk
from models.workitem_model import validate_workitem

def serialize_item(item):
    """
    Serializes MongoDB document fields (specifically ObjectId and Datetime objects)
    into standard JSON-compatible formats.
    """
    if not item:
        return None
    item["_id"] = str(item["_id"])
    for key, val in item.items():
        if isinstance(val, datetime):
            item[key] = val.isoformat()
    return item

def create_workitem(data):
    """
    Validates workitem payload, runs LLM risk assessment,
    calculates SLA due_at, and saves to MongoDB.
    """
    # 1. Run schema validation
    is_valid, cleaned_data = validate_workitem(data, is_update=False)
    if not is_valid:
        raise ValueError(cleaned_data)
        
    # 2. Calculate SLA target due date
    created_at = cleaned_data["created_at"]
    priority = cleaned_data["priority"]
    cleaned_data["due_at"] = calculate_due_date(created_at, priority)
    
    # 3. Classify risk using LLM (Llama 3 or fallback)
    risk_assessment = classify_risk(
        cleaned_data["title"], 
        cleaned_data["description"], 
        priority
    )
    cleaned_data["risk_level"] = risk_assessment["risk_level"]
    cleaned_data["risk_explanation"] = risk_assessment["explanation"]
    
    # 4. Check initial SLA status
    cleaned_data["sla_status"] = check_sla_status(cleaned_data)
    
    # 5. Insert into MongoDB
    result = work_items_collection.insert_one(cleaned_data)
    cleaned_data["_id"] = str(result.inserted_id)
    
    return serialize_item(cleaned_data)

def get_all_workitems():
    """
    Retrieves all workitems, dynamically updating SLA status in the background.
    """
    items = []
    for item in work_items_collection.find():
        # Check and update SLA status dynamically on read
        current_sla = check_sla_status(item)
        if item.get("sla_status") != current_sla:
            work_items_collection.update_one(
                {"_id": item["_id"]},
                {"$set": {"sla_status": current_sla}}
            )
            item["sla_status"] = current_sla
            
        items.append(serialize_item(item))
    return items

def get_workitem_by_id(id):
    """
    Retrieves a single workitem by ID, dynamically updating its SLA status.
    """
    try:
        obj_id = ObjectId(id)
    except InvalidId:
        return None
        
    item = work_items_collection.find_one({"_id": obj_id})
    if item:
        # Check and update SLA status dynamically
        current_sla = check_sla_status(item)
        if item.get("sla_status") != current_sla:
            work_items_collection.update_one(
                {"_id": obj_id},
                {"$set": {"sla_status": current_sla}}
            )
            item["sla_status"] = current_sla
            
        return serialize_item(item)
    return None

def update_workitem(id, data):
    """
    Updates workitem fields partially, validating data and re-calculating
    SLA and AI risk levels if triggered.
    """
    try:
        obj_id = ObjectId(id)
    except InvalidId:
        return 0

    # 1. Check if the workitem exists
    existing = work_items_collection.find_one({"_id": obj_id})
    if not existing:
        return 0

    # 2. Run schema validation
    is_valid, cleaned_data = validate_workitem(data, is_update=True)
    if not is_valid:
        raise ValueError(cleaned_data)

    # 3. Check if we need to update SLA or Risk Level
    priority_changed = "priority" in cleaned_data and cleaned_data["priority"] != existing.get("priority")
    status_changed = "status" in cleaned_data and cleaned_data["status"] != existing.get("status")
    text_changed = ("title" in cleaned_data and cleaned_data["title"] != existing.get("title")) or \
                   ("description" in cleaned_data and cleaned_data["description"] != existing.get("description"))

    # Temporary updated dict to calculate status
    updated_temp = {**existing, **cleaned_data}

    # If priority changed, recalculate due date
    if priority_changed:
        updated_temp["due_at"] = calculate_due_date(
            existing.get("created_at", datetime.utcnow()), 
            cleaned_data["priority"]
        )
        cleaned_data["due_at"] = updated_temp["due_at"]

    # If text or priority changed, run LLM risk classification again
    if text_changed or priority_changed:
        risk_assessment = classify_risk(
            updated_temp.get("title", ""),
            updated_temp.get("description", ""),
            updated_temp.get("priority", "Medium")
        )
        cleaned_data["risk_level"] = risk_assessment["risk_level"]
        cleaned_data["risk_explanation"] = risk_assessment["explanation"]
        updated_temp["risk_level"] = risk_assessment["risk_level"]
        updated_temp["risk_explanation"] = risk_assessment["explanation"]

    # Recalculate SLA status
    cleaned_data["sla_status"] = check_sla_status(updated_temp)

    # 4. Perform update
    result = work_items_collection.update_one(
        {"_id": obj_id},
        {"$set": cleaned_data}
    )
    
    # We return matched_count. This guarantees that if the document exists,
    # we return 1 (success) even if modified_count is 0 (no-op update).
    return result.matched_count

def delete_workitem(id):
    """
    Deletes a workitem by ID.
    """
    try:
        obj_id = ObjectId(id)
    except InvalidId:
        return 0
        
    result = work_items_collection.delete_one({"_id": obj_id})
    return result.deleted_count

def get_workitems_analytics():
    """
    Computes aggregated analytics data for work items, ensuring SLA states are fresh.
    """
    total = work_items_collection.count_documents({})
    
    # Initialize distributions
    status_counts = {"Open": 0, "In Progress": 0, "In Review": 0, "Completed": 0}
    priority_counts = {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}
    sla_counts = {"Met": 0, "At Risk": 0, "Breached": 0}
    risk_counts = {"Low": 0, "Medium": 0, "High": 0}
    
    total_completion_time_seconds = 0
    completed_count = 0
    
    for item in work_items_collection.find():
        # Update SLA status dynamically
        current_sla = check_sla_status(item)
        if item.get("sla_status") != current_sla:
            work_items_collection.update_one(
                {"_id": item["_id"]},
                {"$set": {"sla_status": current_sla}}
            )
            item["sla_status"] = current_sla
            
        status = item.get("status", "Open")
        priority = item.get("priority", "Medium")
        sla = item.get("sla_status", "Met")
        risk = item.get("risk_level", "Low")
        
        if status in status_counts:
            status_counts[status] += 1
        if priority in priority_counts:
            priority_counts[priority] += 1
        if sla in sla_counts:
            sla_counts[sla] += 1
        if risk in risk_counts:
            risk_counts[risk] += 1
            
        if status == "Completed":
            created = item.get("created_at")
            completed = item.get("completed_at")
            if created and completed:
                duration = (completed - created).total_seconds()
                total_completion_time_seconds += duration
                completed_count += 1
                
    avg_completion_hours = round((total_completion_time_seconds / 3600) / completed_count, 1) if completed_count > 0 else 0
    
    # SLA Breach Rate
    sla_breach_rate = round((sla_counts["Breached"] / total * 100), 1) if total > 0 else 0
    
    return {
        "total_count": total,
        "status_distribution": status_counts,
        "priority_distribution": priority_counts,
        "sla_distribution": sla_counts,
        "risk_distribution": risk_counts,
        "avg_completion_hours": avg_completion_hours,
        "sla_breach_rate": sla_breach_rate
    }