import os
from pymongo import MongoClient

# Use environment variable for MongoDB URI if provided, otherwise default to local
mongo_uri = os.environ.get("MONGO_URI", "mongodb://localhost:27017/")

client = MongoClient(mongo_uri)
db = client["quality_analytics"]
work_items_collection = db["work_items"]