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

class Template(BaseModel):
    template_id: str
    user_id: str
    name: str
    dimensions: dict  # {width: float, height: float}
    canvas_data: dict  # plants and layout
    created_at: datetime
    updated_at: datetime

class TemplateCreate(BaseModel):
    name: str
    dimensions: dict
    canvas_data: dict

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
    custom_image: Optional[str] = None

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
    custom_image: Optional[str] = None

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

# Helper function for area calculation
def calculate_polygon_area(coordinates: List[List[float]]) -> tuple:
    """Calculate area and perimeter of polygon from coordinates using Haversine formula"""
    from math import radians, sin, cos, sqrt, atan2
    
    if len(coordinates) < 3:
        return 0.0, 0.0, 0.0
    
    # Earth radius in meters
    R = 6371000
    
    # Calculate area using spherical excess formula
    def haversine_distance(coord1, coord2):
        lat1, lon1 = radians(coord1[0]), radians(coord1[1])
        lat2, lon2 = radians(coord2[0]), radians(coord2[1])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        return R * c
    
    # Calculate perimeter
    perimeter = 0.0
    for i in range(len(coordinates)):
        p1 = coordinates[i]
        p2 = coordinates[(i + 1) % len(coordinates)]
        perimeter += haversine_distance(p1, p2)
    
    # Approximate area calculation (simplified)
    area = 0.0
    for i in range(len(coordinates)):
        j = (i + 1) % len(coordinates)
        area += coordinates[i][1] * coordinates[j][0]
        area -= coordinates[j][1] * coordinates[i][0]
    
    area = abs(area) / 2.0
    # Convert to square meters (rough approximation)
    area_sqm = area * (111320 ** 2) * cos(radians(coordinates[0][0]))
    area_hectares = area_sqm / 10000
    
    return area_sqm, area_hectares, perimeter

# Client endpoints
@api_router.post("/clients", response_model=Client)
async def create_client(client_input: ClientCreate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Create a new client"""
    user = await get_current_user(request, session_token)
    
    client_id = f"client_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    client_doc = {
        "client_id": client_id,
        "user_id": user.user_id,
        "name": client_input.name,
        "location": client_input.location,
        "contact_info": client_input.contact_info,
        "notes": client_input.notes,
        "created_at": now,
        "updated_at": now
    }
    
    await db.clients.insert_one(client_doc)
    client_doc_clean = await db.clients.find_one({"client_id": client_id}, {"_id": 0})
    
    return Client(**client_doc_clean)

@api_router.get("/clients", response_model=List[Client])
async def get_clients(request: Request, session_token: Optional[str] = Cookie(None)):
    """Get all clients for current user"""
    user = await get_current_user(request, session_token)
    
    clients = await db.clients.find({"user_id": user.user_id}, {"_id": 0}).sort("name", 1).to_list(1000)
    return [Client(**c) for c in clients]

@api_router.get("/clients/{client_id}", response_model=Client)
async def get_client(client_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Get a specific client"""
    user = await get_current_user(request, session_token)
    
    client_doc = await db.clients.find_one({"client_id": client_id, "user_id": user.user_id}, {"_id": 0})
    if not client_doc:
        raise HTTPException(status_code=404, detail="Client not found")
    
    return Client(**client_doc)

@api_router.put("/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client_update: ClientUpdate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Update a client"""
    user = await get_current_user(request, session_token)
    
    client_doc = await db.clients.find_one({"client_id": client_id, "user_id": user.user_id}, {"_id": 0})
    if not client_doc:
        raise HTTPException(status_code=404, detail="Client not found")
    
    update_data = {"updated_at": datetime.now(timezone.utc)}
    if client_update.name is not None:
        update_data["name"] = client_update.name
    if client_update.location is not None:
        update_data["location"] = client_update.location
    if client_update.contact_info is not None:
        update_data["contact_info"] = client_update.contact_info
    if client_update.notes is not None:
        update_data["notes"] = client_update.notes
    
    await db.clients.update_one({"client_id": client_id}, {"$set": update_data})
    
    updated_doc = await db.clients.find_one({"client_id": client_id}, {"_id": 0})
    return Client(**updated_doc)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Delete a client"""
    user = await get_current_user(request, session_token)
    
    result = await db.clients.delete_one({"client_id": client_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Also delete associated boundaries and designs
    await db.boundaries.delete_many({"client_id": client_id})
    await db.designs.delete_many({"client_id": client_id})
    
    return {"message": "Client deleted successfully"}

# Boundary endpoints
@api_router.post("/boundaries", response_model=Boundary)
async def create_boundary(boundary_input: BoundaryCreate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Create a boundary for a client"""
    user = await get_current_user(request, session_token)
    
    # Verify client belongs to user
    client_doc = await db.clients.find_one({"client_id": boundary_input.client_id, "user_id": user.user_id})
    if not client_doc:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Calculate area and perimeter
    area_sqm, area_hectares, perimeter_m = calculate_polygon_area(boundary_input.coordinates)
    
    boundary_id = f"boundary_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    boundary_doc = {
        "boundary_id": boundary_id,
        "client_id": boundary_input.client_id,
        "user_id": user.user_id,
        "coordinates": boundary_input.coordinates,
        "area_sqm": area_sqm,
        "area_hectares": area_hectares,
        "perimeter_m": perimeter_m,
        "input_method": boundary_input.input_method,
        "created_at": now
    }
    
    await db.boundaries.insert_one(boundary_doc)
    boundary_doc_clean = await db.boundaries.find_one({"boundary_id": boundary_id}, {"_id": 0})
    
    return Boundary(**boundary_doc_clean)

@api_router.get("/boundaries/client/{client_id}", response_model=List[Boundary])
async def get_client_boundaries(client_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Get all boundaries for a client"""
    user = await get_current_user(request, session_token)
    
    boundaries = await db.boundaries.find({"client_id": client_id, "user_id": user.user_id}, {"_id": 0}).to_list(1000)
    return [Boundary(**b) for b in boundaries]

@api_router.get("/boundaries/{boundary_id}", response_model=Boundary)
async def get_boundary(boundary_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Get a specific boundary"""
    user = await get_current_user(request, session_token)
    
    boundary_doc = await db.boundaries.find_one({"boundary_id": boundary_id, "user_id": user.user_id}, {"_id": 0})
    if not boundary_doc:
        raise HTTPException(status_code=404, detail="Boundary not found")
    
    return Boundary(**boundary_doc)

@api_router.delete("/boundaries/{boundary_id}")
async def delete_boundary(boundary_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Delete a boundary"""
    user = await get_current_user(request, session_token)
    
    result = await db.boundaries.delete_one({"boundary_id": boundary_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Boundary not found")
    
    return {"message": "Boundary deleted successfully"}

# Template endpoints (Phase 5)
@api_router.post("/templates", response_model=Template)
async def create_template(template_input: TemplateCreate, request: Request, session_token: Optional[str] = Cookie(None)):
    """Create a design template"""
    user = await get_current_user(request, session_token)
    
    template_id = f"template_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    template_doc = {
        "template_id": template_id,
        "user_id": user.user_id,
        "name": template_input.name,
        "dimensions": template_input.dimensions,
        "canvas_data": template_input.canvas_data,
        "created_at": now,
        "updated_at": now
    }
    
    await db.templates.insert_one(template_doc)
    template_doc_clean = await db.templates.find_one({"template_id": template_id}, {"_id": 0})
    
    return Template(**template_doc_clean)

@api_router.get("/templates", response_model=List[Template])
async def get_templates(request: Request, session_token: Optional[str] = Cookie(None)):
    """Get all templates for current user"""
    user = await get_current_user(request, session_token)
    
    templates = await db.templates.find({"user_id": user.user_id}, {"_id": 0}).sort("name", 1).to_list(1000)
    return [Template(**t) for t in templates]

@api_router.get("/templates/{template_id}", response_model=Template)
async def get_template(template_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Get a specific template"""
    user = await get_current_user(request, session_token)
    
    template_doc = await db.templates.find_one({"template_id": template_id, "user_id": user.user_id}, {"_id": 0})
    if not template_doc:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return Template(**template_doc)

@api_router.delete("/templates/{template_id}")
async def delete_template(template_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Delete a template"""
    user = await get_current_user(request, session_token)
    
    result = await db.templates.delete_one({"template_id": template_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return {"message": "Template deleted successfully"}

@api_router.post("/designs/{design_id}/replicate")
async def replicate_template(design_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Replicate design as template across a boundary"""
    user = await get_current_user(request, session_token)
    
    # Get design
    design_doc = await db.designs.find_one({"design_id": design_id, "user_id": user.user_id}, {"_id": 0})
    if not design_doc:
        raise HTTPException(status_code=404, detail="Design not found")
    
    # Get boundary if client_id exists
    if not design_doc.get("client_id"):
        raise HTTPException(status_code=400, detail="Design must be associated with a client")
    
    boundaries = await db.boundaries.find({"client_id": design_doc["client_id"]}, {"_id": 0}).to_list(10)
    if not boundaries:
        raise HTTPException(status_code=404, detail="No boundary found for this client")
    
    boundary = boundaries[0]  # Use first boundary
    
    # Calculate template dimensions (use canvas bounds)
    canvas_data = design_doc["canvas_data"]
    plants = canvas_data.get("plants", [])
    
    if not plants:
        raise HTTPException(status_code=400, detail="Design has no plants")
    
    # Calculate bounding box
    min_x = min(p["x"] for p in plants)
    max_x = max(p["x"] for p in plants)
    min_y = min(p["y"] for p in plants)
    max_y = max(p["y"] for p in plants)
    
    grid_size = canvas_data.get("grid_size", 1)
    template_width = (max_x - min_x + 2) * grid_size
    template_height = (max_y - min_y + 2) * grid_size
    
    # Calculate how many templates fit in boundary
    # Simplified: use rectangular approximation
    boundary_area_sqm = boundary["area_sqm"]
    template_area_sqm = template_width * template_height
    
    num_templates = int(boundary_area_sqm / template_area_sqm)
    
    # Calculate plant quantities
    plant_counts = {}
    for plant in plants:
        name = plant["name"]
        plant_counts[name] = plant_counts.get(name, 0) + 1
    
    total_counts = {name: count * num_templates for name, count in plant_counts.items()}
    
    return {
        "template_dimensions": {"width": template_width, "height": template_height},
        "template_area_sqm": template_area_sqm,
        "boundary_area_sqm": boundary_area_sqm,
        "num_templates": num_templates,
        "plant_counts_per_template": plant_counts,
        "total_plant_counts": total_counts,
        "coverage_percentage": (num_templates * template_area_sqm / boundary_area_sqm) * 100
    }

# Export endpoint (Phase 7)
@api_router.get("/designs/{design_id}/export")
async def export_design(design_id: str, format: str, request: Request, session_token: Optional[str] = Cookie(None)):
    """Export design data in various formats"""
    user = await get_current_user(request, session_token)
    
    design_doc = await db.designs.find_one({"design_id": design_id, "user_id": user.user_id}, {"_id": 0})
    if not design_doc:
        raise HTTPException(status_code=404, detail="Design not found")
    
    if format == "json":
        return design_doc
    elif format == "plant_list":
        # Return plant quantities
        plants = design_doc["canvas_data"].get("plants", [])
        plant_counts = {}
        for plant in plants:
            name = plant["name"]
            plant_counts[name] = plant_counts.get(name, 0) + 1
        
        return {
            "design_name": design_doc["name"],
            "total_plants": len(plants),
            "plant_counts": plant_counts
        }
    else:
        raise HTTPException(status_code=400, detail="Unsupported format")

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
        "custom_image": plant_input.custom_image,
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