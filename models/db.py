import logging
from pymongo import MongoClient
import mongomock
from config import Config

# Try to connect to a real MongoDB instance for persistence
try:
    # Set a short timeout so it doesn't hang if MongoDB is not running
    client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=2000)
    client.server_info() # This triggers an actual connection attempt
    db = client.get_database()
    print(f"Connected to persistent MongoDB at {Config.MONGO_URI}")
except Exception as e:
    print(f"Warning: Real MongoDB connection failed ({e}). Using in-memory database (data will be lost on restart).")
    client = mongomock.MongoClient()
    db = client.db

def init_db():
    """Initialize database collections and indexes."""
    try:
        # Users Collection Indexes
        db.users.create_index("email", unique=True)
        db.users.create_index("username", unique=True)
        
        # Mongomock does not support text indexes, so we skip them here.
        db.recipes.create_index([("createdAt", -1)])
        
        # Favorites and Likes Collections Indexes
        db.likes.create_index([("user_id", 1), ("recipe_id", 1)], unique=True)
        db.favorites.create_index([("user_id", 1), ("recipe_id", 1)], unique=True)
        
        # Follows Collection Indexes
        db.followers.create_index([("follower_id", 1), ("following_id", 1)], unique=True)
        
        logging.info("MongoDB indexes successfully created.")
    except Exception as e:
        logging.error(f"Error initializing DB indexes: {e}")
