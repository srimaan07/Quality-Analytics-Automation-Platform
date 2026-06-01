import os
import json
import requests

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")

def fallback_classify_risk(title, description, priority):
    """
    Intelligent heuristic fallback to classify risk when Llama 3 is unavailable.
    """
    text = f"{title} {description}".lower()
    
    # Priority-based triggers
    if priority == "Critical":
        risk_level = "High"
        explanation = "Automatically classified as High Risk due to Critical priority designation."
    elif priority == "High":
        risk_level = "High"
        explanation = "Automatically classified as High Risk due to High priority designation."
    else:
        # Keyword-based triggers
        high_keywords = [
            "security", "payment", "auth", "login", "credentials", "leak", 
            "crash", "corrupted", "down", "vulnerability", "breach", "fail", 
            "fatal", "billing", "credit card", "stripe", "gateway", "injection"
        ]
        medium_keywords = [
            "slow", "performance", "ui bug", "incorrect", "missing", "api", 
            "broken", "database", "validation", "form", "filter", "search",
            "css", "style", "page"
        ]
        
        if any(kw in text for kw in high_keywords):
            risk_level = "High"
            explanation = "Heuristic Analysis: High Risk flagged due to critical system, security, or transaction-related keywords detected in the task content."
        elif any(kw in text for kw in medium_keywords):
            risk_level = "Medium"
            explanation = "Heuristic Analysis: Medium Risk flagged due to standard functional, performance, or database-related keywords detected."
        else:
            risk_level = "Low"
            explanation = "Heuristic Analysis: Low Risk. No security, transaction, or critical system keywords detected in the description."

    return {
        "risk_level": risk_level,
        "explanation": f"{explanation} (Rule-Based Fallback)"
    }

def classify_risk(title, description, priority):
    """
    Attempts to classify work item risk using local Llama 3.
    Falls back to heuristics if Ollama is not running or fails.
    """
    # Clean description to prevent None errors
    desc = description or ""
    
    try:
        payload = {
            "model": "llama3",
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are an AI software quality risk classifier. Analyze the work item and respond "
                        "ONLY with a JSON object containing keys: 'risk_level' (must be one of: 'Low', 'Medium', 'High') "
                        "and 'explanation' (a 1-2 sentence concise explanation of the risk assessment)."
                    )
                },
                {
                    "role": "user",
                    "content": f"Title: {title}\nDescription: {desc}\nPriority: {priority}"
                }
            ],
            "format": "json",
            "stream": False
        }
        
        response = requests.post(
            f"{OLLAMA_URL}/api/chat",
            json=payload,
            timeout=2.0  # Low timeout to prevent blocking API responses
        )
        
        if response.status_code == 200:
            res_data = response.json()
            content_str = res_data.get("message", {}).get("content", "")
            result = json.loads(content_str)
            
            risk_level = result.get("risk_level", "Medium")
            if risk_level not in ["Low", "Medium", "High"]:
                risk_level = "Medium"
                
            return {
                "risk_level": risk_level,
                "explanation": f"{result.get('explanation', 'AI risk classification completed.')} (Llama 3)"
            }
            
    except Exception:
        # Silently fail and use fallback
        pass
        
    return fallback_classify_risk(title, desc, priority)
