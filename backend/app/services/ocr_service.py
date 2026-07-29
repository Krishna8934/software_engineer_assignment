import random
import re
from typing import Dict, Any

class OCRService:
    @staticmethod
    def extract_receipt_data(filename: str) -> Dict[str, Any]:
        """
        Simulates OCR text extraction from a receipt file.
        Uses keywords in filename to determine likely category and amount.
        """
        lower_name = filename.lower()
        
        # Default mock values
        extracted = {
            "title": "Receipt Upload",
            "suggested_category": "Others",
            "amount": float(round(random.uniform(10.0, 150.0), 2)),
            "currency": "USD",
            "merchant": "Unknown Merchant",
            "confidence": 0.85
        }
        
        if "uber" in lower_name or "taxi" in lower_name or "lyft" in lower_name:
            extracted["title"] = "Uber Ride"
            extracted["suggested_category"] = "Travel & Lodging"
            extracted["amount"] = float(round(random.uniform(15.0, 60.0), 2))
            extracted["merchant"] = "Uber Inc."
            extracted["confidence"] = 0.96
            
        elif "aws" in lower_name or "amazon web" in lower_name:
            extracted["title"] = "AWS Subscription"
            extracted["suggested_category"] = "Software & SaaS"
            extracted["amount"] = float(round(random.uniform(80.0, 500.0), 2))
            extracted["merchant"] = "Amazon Web Services"
            extracted["confidence"] = 0.98
            
        elif "github" in lower_name:
            extracted["title"] = "GitHub Team Subscription"
            extracted["suggested_category"] = "Software & SaaS"
            extracted["amount"] = 20.0
            extracted["merchant"] = "GitHub, Inc."
            extracted["confidence"] = 0.99
            
        elif "slack" in lower_name:
            extracted["title"] = "Slack Pro Plan"
            extracted["suggested_category"] = "Software & SaaS"
            extracted["amount"] = 48.0
            extracted["merchant"] = "Slack Technologies"
            extracted["confidence"] = 0.97
            
        elif "starbucks" in lower_name or "coffee" in lower_name:
            extracted["title"] = "Client Coffee"
            extracted["suggested_category"] = "Meals & Entertainment"
            extracted["amount"] = float(round(random.uniform(5.0, 25.0), 2))
            extracted["merchant"] = "Starbucks"
            extracted["confidence"] = 0.93
            
        elif "restaurant" in lower_name or "dinner" in lower_name or "lunch" in lower_name:
            extracted["title"] = "Business Dinner"
            extracted["suggested_category"] = "Meals & Entertainment"
            extracted["amount"] = float(round(random.uniform(40.0, 150.0), 2))
            extracted["merchant"] = "Local Dine-In"
            extracted["confidence"] = 0.91
            
        elif "hotel" in lower_name or "lodging" in lower_name:
            extracted["title"] = "Hotel Stay"
            extracted["suggested_category"] = "Travel & Lodging"
            extracted["amount"] = float(round(random.uniform(150.0, 450.0), 2))
            extracted["merchant"] = "Marriott / Hilton"
            extracted["confidence"] = 0.94

        # Parse potential price formats in name, e.g. receipt_54_90.png
        price_match = re.search(r"(\d+)[_\-](\d{2})", lower_name)
        if price_match:
            try:
                extracted["amount"] = float(f"{price_match.group(1)}.{price_match.group(2)}")
            except ValueError:
                pass

        return extracted
