from fastapi import FastAPI, APIRouter, HTTPException, Cookie, Response, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime

class SessionData(BaseModel):
    session_token: str
    user: User

class Design(BaseModel):
    design_id: str
    user_id: str
    client_id: Optional[str] = None
    name: str
    canvas_data: dict
    created_at: datetime
    updated_at: datetime
    status: str = "draft"  # draft, active, archived

class DesignCreate(BaseModel):
    name: str
    client_id: Optional[str] = None
    canvas_data: dict = {}

class DesignUpdate(BaseModel):
    name: Optional[str] = None
    canvas_data: Optional[dict] = None
    status: Optional[str] = None
    client_id: Optional[str] = None

class Client(BaseModel):
    client_id: str
    user_id: str
    name: str
    location: str
    contact_info: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ClientCreate(BaseModel):
    name: str
    location: str
    contact_info: Optional[str] = None
    notes: Optional[str] = None

class ClientUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    contact_info: Optional[str] = None
    notes: Optional[str] = None

class Boundary(BaseModel):
    boundary_id: str
    client_id: str
    user_id: str
    coordinates: List[List[float]]  # [[lat, lng], [lat, lng], ...]
    area_sqm: float
    area_hectares: float
    perimeter_m: float
    created_at: datetime
    input_method: str  # gps, map_draw, kml_upload

class BoundaryCreate(BaseModel):
    client_id: str
    coordinates: List[List[float]]
    input_method: str

class Plant(BaseModel):
    plant_id: str
    name: str
    scientific_name: str
    local_names: dict
    canopy_diameter: float
    recommended_spacing: float
    water_needs: str
    sun_needs: str
    function_tags: List[str]
    thriving_zones: List[str]
    plant_type: str
    is_custom: bool
    description: str
    user_id: Optional[str] = None

class PlantCreate(BaseModel):
    name: str
    scientific_name: str
    local_names: dict = {}
    canopy_diameter: float
    recommended_spacing: float
    water_needs: str
    sun_needs: str
    function_tags: List[str] = []
    thriving_zones: List[str]
    plant_type: str
    description: str = ""

# Helper function to get user from session
async def get_current_user(request: Request, session_token: Optional[str] = Cookie(None)) -> User:
    # Try cookie first, then Authorization header
    token = session_token
    if not token:
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find session in database
    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiration
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user data
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    # Convert datetime if string
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

# Authentication endpoints
@api_router.post("/auth/session")
async def create_session(session_id: str, response: Response):
    """Exchange session_id for session_token and user data"""
    try:
        # Call Emergent Auth API
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id},
                timeout=10.0
            )
            resp.raise_for_status()
            data = resp.json()
        
        # Extract user info
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        email = data.get("email")
        name = data.get("name")
        picture = data.get("picture")
        session_token = data.get("session_token")
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": email}, {"_id": 0})
        if existing_user:
            user_id = existing_user["user_id"]
            # Update user info
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {"name": name, "picture": picture}}
            )
        else:
            # Create new user
            user_doc = {
                "user_id": user_id,
                "email": email,
                "name": name,
                "picture": picture,
                "created_at": datetime.now(timezone.utc)
            }
            await db.users.insert_one(user_doc)
        
        # Store session
        session_doc = {
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc)
        }
        await db.user_sessions.insert_one(session_doc)
        
        # Set httpOnly cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7*24*60*60
        )
        
        # Get user data
        user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        return {"user": user_doc}
        
    except httpx.HTTPError as e:
        raise HTTPException(status_code=400, detail=f"Auth error: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")

@api_router.get("/auth/me")
async def get_me(request: Request, session_token: Optional[str] = Cookie(None)):
    """Get current user from session"""
    user = await get_current_user(request, session_token)
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response, session_token: Optional[str] = Cookie(None)):
    """Logout user and clear session"""
    token = session_token
    if not token:
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
    
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# Design endpoints
@api_router.post("/designs", response_model=Design)
async def create_design(design_input: DesignCreate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Create a new design"""
    user = await get_current_user(request, session_token)
    
    design_id = f"design_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    design_doc = {
        "design_id": design_id,
        "user_id": user.user_id,
        "client_id": design_input.client_id,
        "name": design_input.name,
        "canvas_data": design_input.canvas_data,
        "created_at": now,
        "updated_at": now,
        "status": "draft"
    }
    
    await db.designs.insert_one(design_doc)
    design_doc_clean = await db.designs.find_one({"design_id": design_id}, {"_id": 0})
    
    return Design(**design_doc_clean)

@api_router.get("/designs", response_model=List[Design])
async def get_designs(request: Request, session_token: Optional[str] = Cookie(None), status: Optional[str] = None):
    """Get all designs for current user"""
    user = await get_current_user(request, session_token)
    
    query = {"user_id": user.user_id}
    if status:
        query["status"] = status
    
    designs = await db.designs.find(query, {"_id": 0}).sort("updated_at", -1).to_list(1000)
    return [Design(**d) for d in designs]

@api_router.get("/designs/{design_id}", response_model=Design)
async def get_design(design_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Get a specific design"""
    user = await get_current_user(request, session_token)
    
    design_doc = await db.designs.find_one({"design_id": design_id, "user_id": user.user_id}, {"_id": 0})
    if not design_doc:
        raise HTTPException(status_code=404, detail="Design not found")
    
    return Design(**design_doc)

@api_router.put("/designs/{design_id}", response_model=Design)
async def update_design(design_id: str, design_update: DesignUpdate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Update a design"""
    user = await get_current_user(request, session_token)
    
    # Check if design exists and belongs to user
    design_doc = await db.designs.find_one({"design_id": design_id, "user_id": user.user_id}, {"_id": 0})
    if not design_doc:
        raise HTTPException(status_code=404, detail="Design not found")
    
    # Build update dict
    update_data = {"updated_at": datetime.now(timezone.utc)}
    if design_update.name is not None:
        update_data["name"] = design_update.name
    if design_update.canvas_data is not None:
        update_data["canvas_data"] = design_update.canvas_data
    if design_update.status is not None:
        update_data["status"] = design_update.status
    
    await db.designs.update_one({"design_id": design_id}, {"$set": update_data})
    
    updated_doc = await db.designs.find_one({"design_id": design_id}, {"_id": 0})
    return Design(**updated_doc)

@api_router.delete("/designs/{design_id}")
async def delete_design(design_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Delete a design"""
    user = await get_current_user(request, session_token)
    
    result = await db.designs.delete_one({"design_id": design_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Design not found")
    
    return {"message": "Design deleted successfully"}

# Plant Library endpoints
@api_router.get("/plants", response_model=List[Plant])
async def get_plants(
    request: Request,
    session_token: Optional[str] = Cookie(None),
    plant_type: Optional[str] = None,
    water_needs: Optional[str] = None,
    sun_needs: Optional[str] = None,
    zone: Optional[str] = None,
    search: Optional[str] = None
):
    """Get all plants with optional filters"""
    user = await get_current_user(request, session_token)
    
    query = {}
    
    # Include system plants and user's custom plants
    query["$or"] = [
        {"is_custom": False},
        {"is_custom": True, "user_id": user.user_id}
    ]
    
    # Apply filters
    if plant_type:
        query["plant_type"] = plant_type
    if water_needs:
        query["water_needs"] = water_needs
    if sun_needs:
        query["sun_needs"] = sun_needs
    if zone:
        query["thriving_zones"] = zone
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"scientific_name": {"$regex": search, "$options": "i"}},
            {"local_names.telugu": {"$regex": search, "$options": "i"}},
            {"local_names.hindi": {"$regex": search, "$options": "i"}}
        ]
    
    plants = await db.plants.find(query, {"_id": 0}).sort("name", 1).to_list(1000)
    return [Plant(**p) for p in plants]

@api_router.post("/plants", response_model=Plant)
async def create_custom_plant(plant_input: PlantCreate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Create a custom plant"""
    user = await get_current_user(request, session_token)
    
    # Check for duplicate plant name (case-insensitive)
    existing_plant = await db.plants.find_one({
        "$or": [
            {"name": {"$regex": f"^{plant_input.name}$", "$options": "i"}},
            {"scientific_name": {"$regex": f"^{plant_input.scientific_name}$", "$options": "i"}}
        ]
    })
    
    if existing_plant:
        raise HTTPException(status_code=400, detail="A plant with this name or scientific name already exists")
    
    plant_id = f"custom_{uuid.uuid4().hex[:12]}"
    
    plant_doc = {
        "plant_id": plant_id,
        "name": plant_input.name,
        "scientific_name": plant_input.scientific_name,
        "local_names": plant_input.local_names,
        "canopy_diameter": plant_input.canopy_diameter,
        "recommended_spacing": plant_input.recommended_spacing,
        "water_needs": plant_input.water_needs,
        "sun_needs": plant_input.sun_needs,
        "function_tags": plant_input.function_tags,
        "thriving_zones": plant_input.thriving_zones,
        "plant_type": plant_input.plant_type,
        "description": plant_input.description,
        "is_custom": True,
        "user_id": user.user_id
    }
    
    await db.plants.insert_one(plant_doc)
    plant_doc_clean = await db.plants.find_one({"plant_id": plant_id}, {"_id": 0})
    
    return Plant(**plant_doc_clean)

@api_router.get("/plants/{plant_id}", response_model=Plant)
async def get_plant(plant_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Get a specific plant"""
    user = await get_current_user(request, session_token)
    
    plant_doc = await db.plants.find_one({"plant_id": plant_id}, {"_id": 0})
    if not plant_doc:
        raise HTTPException(status_code=404, detail="Plant not found")
    
    # Check if user has access to this plant
    if plant_doc.get("is_custom") and plant_doc.get("user_id") != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return Plant(**plant_doc)

@api_router.delete("/plants/{plant_id}")
async def delete_plant(plant_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Delete a custom plant"""
    user = await get_current_user(request, session_token)
    
    # Check if plant exists and belongs to user
    plant_doc = await db.plants.find_one({"plant_id": plant_id}, {"_id": 0})
    if not plant_doc:
        raise HTTPException(status_code=404, detail="Plant not found")
    
    # Only allow deletion of custom plants by their owner
    if not plant_doc.get("is_custom"):
        raise HTTPException(status_code=403, detail="Cannot delete system plants")
    
    if plant_doc.get("user_id") != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    result = await db.plants.delete_one({"plant_id": plant_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Plant not found")
    
    return {"message": "Plant deleted successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()