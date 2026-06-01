from datetime import datetime, timedelta

# SLA Target Durations
SLA_TARGETS = {
    "Critical": timedelta(hours=4),
    "High": timedelta(days=1),
    "Medium": timedelta(days=3),
    "Low": timedelta(days=7)
}

def calculate_due_date(created_at, priority):
    """
    Calculates the due date for a work item based on its creation time and priority.
    """
    if not created_at:
        created_at = datetime.utcnow()
    duration = SLA_TARGETS.get(priority, SLA_TARGETS["Medium"])
    return created_at + duration

def check_sla_status(item):
    """
    Computes SLA status for a work item dictionary.
    Returns: "Met", "At Risk", "Breached"
    """
    status = item.get("status")
    priority = item.get("priority", "Medium")
    created_at = item.get("created_at")
    due_at = item.get("due_at")
    completed_at = item.get("completed_at")
    
    if not created_at:
        return "Met"
        
    if not due_at:
        # Fallback in case due_at is not stored
        due_at = calculate_due_date(created_at, priority)
        
    now = datetime.utcnow()
    
    # If the work item is completed
    if status == "Completed":
        # If there's a completion timestamp, check it against due_at
        comp_time = completed_at if completed_at else now
        if comp_time <= due_at:
            return "Met"
        else:
            return "Breached"
            
    # Active item (not Completed)
    if now > due_at:
        return "Breached"
        
    # Check if "At Risk" (less than 20% of SLA time remaining)
    total_duration = SLA_TARGETS.get(priority, SLA_TARGETS["Medium"])
    time_remaining = due_at - now
    
    if time_remaining < (total_duration * 0.20):
        return "At Risk"
        
    return "Met"
