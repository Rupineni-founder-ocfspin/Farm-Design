from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
from jose import jwt, JWTError
import razorpay
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'default-secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7

# Razorpay Config
razorpay_client = None
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET')
# Only initialize Razorpay if we have real credentials (not demo/test keys)
if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET and not RAZORPAY_KEY_ID.startswith('rzp_test_demo'):
    try:
        razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
    except Exception as e:
        logger.warning(f"Razorpay initialization failed: {e}")

# LLM Config
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Security
security = HTTPBearer()

app = FastAPI(title="OCF-SPIN API", description="Organic Carbon Farming - Seeds, Pests, Infections, Nutrients")
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============= MODELS =============

class LandDetail(BaseModel):
    survey_number: str
    extent_acres: float
    land_type: str  # "wet" or "dry"

class PreviousCrop(BaseModel):
    category: str  # grains, cereals, pulses, millets, oil_seeds, vegetables, fruits, flowers, other
    crop_name: str
    farming_method: str  # natural, organic, chemical

class BankDetails(BaseModel):
    account_number: str
    ifsc_code: str
    account_holder_name: str

class FarmerRegister(BaseModel):
    mobile: str
    password: str
    name: str
    bank_details: Optional[BankDetails] = None
    land_details: List[LandDetail] = []
    previous_crops: List[PreviousCrop] = []

class FarmerLogin(BaseModel):
    mobile: str
    password: str

class FarmerUpdate(BaseModel):
    name: Optional[str] = None
    bank_details: Optional[BankDetails] = None
    land_details: Optional[List[LandDetail]] = None
    previous_crops: Optional[List[PreviousCrop]] = None

class SubscriptionCreate(BaseModel):
    plan_type: str  # "group_classes" or "carbon_credits"

class PaymentVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

class ConsultationRequest(BaseModel):
    crop_type: str
    extent_acres: float
    issue_description: str
    preferred_language: str = "en"

class DiagnosisRequest(BaseModel):
    language: str = "en"

# ============= AUTH HELPERS =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(mobile: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    return jwt.encode({"sub": mobile, "exp": expiration}, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_farmer(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        mobile = payload.get("sub")
        if not mobile:
            raise HTTPException(status_code=401, detail="Invalid token")
        farmer = await db.farmers.find_one({"mobile": mobile}, {"_id": 0})
        if not farmer:
            raise HTTPException(status_code=401, detail="Farmer not found")
        return farmer
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============= AUTH ROUTES =============

@api_router.post("/auth/register")
async def register_farmer(data: FarmerRegister):
    existing = await db.farmers.find_one({"mobile": data.mobile})
    if existing:
        raise HTTPException(status_code=400, detail="Mobile number already registered")
    
    farmer_doc = {
        "id": str(uuid.uuid4()),
        "mobile": data.mobile,
        "password": hash_password(data.password),
        "name": data.name,
        "bank_details": data.bank_details.model_dump() if data.bank_details else None,
        "land_details": [ld.model_dump() for ld in data.land_details],
        "previous_crops": [pc.model_dump() for pc in data.previous_crops],
        "subscription": None,
        "carbon_credits_enrolled": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.farmers.insert_one(farmer_doc)
    token = create_token(data.mobile)
    farmer_doc.pop("password")
    farmer_doc.pop("_id", None)
    return {"token": token, "farmer": farmer_doc}

@api_router.post("/auth/login")
async def login_farmer(data: FarmerLogin):
    farmer = await db.farmers.find_one({"mobile": data.mobile})
    if not farmer or not verify_password(data.password, farmer["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(data.mobile)
    farmer.pop("password")
    farmer.pop("_id", None)
    return {"token": token, "farmer": farmer}

# ============= FARMER ROUTES =============

@api_router.get("/farmers/profile")
async def get_profile(farmer: dict = Depends(get_current_farmer)):
    return farmer

@api_router.put("/farmers/profile")
async def update_profile(data: FarmerUpdate, farmer: dict = Depends(get_current_farmer)):
    update_doc = {}
    if data.name:
        update_doc["name"] = data.name
    if data.bank_details:
        update_doc["bank_details"] = data.bank_details.model_dump()
    if data.land_details is not None:
        update_doc["land_details"] = [ld.model_dump() for ld in data.land_details]
    if data.previous_crops is not None:
        update_doc["previous_crops"] = [pc.model_dump() for pc in data.previous_crops]
    
    if update_doc:
        await db.farmers.update_one({"mobile": farmer["mobile"]}, {"$set": update_doc})
    
    updated = await db.farmers.find_one({"mobile": farmer["mobile"]}, {"_id": 0, "password": 0})
    return updated

# ============= SUBSCRIPTION ROUTES =============

SUBSCRIPTION_PLANS = {
    "group_classes": {
        "name": "Group Classes",
        "name_te": "గ్రూప్ క్లాసులు",
        "price": 250000,  # ₹2,500 in paise
        "duration_days": 365,
        "features": ["Crop practice sheet", "Group training sessions", "SPIN knowledge access"],
        "features_te": ["పంట అభ్యాస పత్రం", "గ్రూప్ శిక్షణ సెషన్లు", "SPIN జ్ఞానం యాక్సెస్"]
    },
    "carbon_credits": {
        "name": "Carbon Credits Climate Program",
        "name_te": "కార్బన్ క్రెడిట్స్ క్లైమేట్ ప్రోగ్రామ్",
        "price": 500000,  # ₹5,000 in paise (one-time)
        "duration_days": None,  # One-time, no expiry
        "features": ["Multiple evaluation stages", "Carbon credits certification", "Premium support"],
        "features_te": ["బహుళ మూల్యాంకన దశలు", "కార్బన్ క్రెడిట్స్ సర్టిఫికేషన్", "ప్రీమియం సపోర్ట్"]
    }
}

@api_router.get("/subscriptions/plans")
async def get_plans():
    return SUBSCRIPTION_PLANS

@api_router.post("/subscriptions/create-order")
async def create_subscription_order(data: SubscriptionCreate, farmer: dict = Depends(get_current_farmer)):
    if data.plan_type not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=400, detail="Invalid plan type")
    
    plan = SUBSCRIPTION_PLANS[data.plan_type]
    
    if not razorpay_client:
        # Demo mode - create mock order
        order_id = f"order_demo_{uuid.uuid4().hex[:16]}"
        order_doc = {
            "id": order_id,
            "farmer_mobile": farmer["mobile"],
            "plan_type": data.plan_type,
            "amount": plan["price"],
            "currency": "INR",
            "status": "created",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.orders.insert_one(order_doc)
        return {"order_id": order_id, "amount": plan["price"], "currency": "INR", "key_id": RAZORPAY_KEY_ID or "demo"}
    
    # Create Razorpay order
    order_data = {
        "amount": plan["price"],
        "currency": "INR",
        "receipt": f"ocf_{farmer['mobile'][:10]}_{data.plan_type[:5]}"
    }
    razorpay_order = razorpay_client.order.create(data=order_data)
    
    order_doc = {
        "id": razorpay_order["id"],
        "farmer_mobile": farmer["mobile"],
        "plan_type": data.plan_type,
        "amount": plan["price"],
        "currency": "INR",
        "status": "created",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    
    return {"order_id": razorpay_order["id"], "amount": plan["price"], "currency": "INR", "key_id": RAZORPAY_KEY_ID}

@api_router.post("/subscriptions/verify-payment")
async def verify_payment(data: PaymentVerify, farmer: dict = Depends(get_current_farmer)):
    order = await db.orders.find_one({"id": data.razorpay_order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # For demo mode, skip verification
    if not razorpay_client or data.razorpay_order_id.startswith("order_demo_"):
        # Demo verification - auto approve
        pass
    else:
        # Verify signature
        try:
            razorpay_client.utility.verify_payment_signature({
                "razorpay_order_id": data.razorpay_order_id,
                "razorpay_payment_id": data.razorpay_payment_id,
                "razorpay_signature": data.razorpay_signature
            })
        except Exception:
            raise HTTPException(status_code=400, detail="Payment verification failed")
    
    # Update order status
    await db.orders.update_one(
        {"id": data.razorpay_order_id},
        {"$set": {"status": "paid", "payment_id": data.razorpay_payment_id}}
    )
    
    # Update farmer subscription
    plan_type = order["plan_type"]
    plan = SUBSCRIPTION_PLANS[plan_type]
    
    if plan_type == "group_classes":
        expiry = datetime.now(timezone.utc) + timedelta(days=plan["duration_days"])
        await db.farmers.update_one(
            {"mobile": farmer["mobile"]},
            {"$set": {"subscription": {"plan": plan_type, "expires_at": expiry.isoformat(), "active": True}}}
        )
    else:  # carbon_credits - one-time
        await db.farmers.update_one(
            {"mobile": farmer["mobile"]},
            {"$set": {"carbon_credits_enrolled": True}}
        )
    
    return {"status": "success", "message": "Payment verified and subscription activated"}

# ============= SPIN KNOWLEDGE ROUTES =============

SEEDS_DATA = [
    {"id": "s1", "name": "Hybrid Seeds", "name_te": "హైబ్రిడ్ విత్తనాలు", "description": "High yield varieties suitable for irrigated lands", "description_te": "నీటిపారుదల భూములకు తగిన అధిక దిగుబడి రకాలు", "image": "https://images.pexels.com/photos/1105019/pexels-photo-1105019.jpeg"},
    {"id": "s2", "name": "Heirloom Seeds", "name_te": "వారసత్వ విత్తనాలు", "description": "Traditional varieties preserved for generations", "description_te": "తరాలుగా భద్రపరచబడిన సంప్రదాయ రకాలు", "image": "https://images.pexels.com/photos/4750270/pexels-photo-4750270.jpeg"},
    {"id": "s3", "name": "Organic Seeds", "name_te": "సేంద్రీయ విత్తనాలు", "description": "Certified organic seeds without chemical treatment", "description_te": "రసాయన చికిత్స లేకుండా సర్టిఫైడ్ సేంద్రీయ విత్తనాలు", "image": "https://images.pexels.com/photos/1084540/pexels-photo-1084540.jpeg"},
    {"id": "s4", "name": "Drought Resistant", "name_te": "కరువు నిరోధక", "description": "Seeds suitable for dry land farming", "description_te": "వర్షాధార వ్యవసాయానికి అనువైన విత్తనాలు", "image": "https://images.pexels.com/photos/2132250/pexels-photo-2132250.jpeg"}
]

PESTS_DATA = [
    {"id": "p1", "category": "Sucking Pests", "category_te": "పీల్చే పురుగులు", "name": "Aphids", "name_te": "పేనులు", "description": "Small insects that suck plant sap", "description_te": "మొక్కల రసాన్ని పీల్చే చిన్న కీటకాలు", "image": "https://images.pexels.com/photos/1067677/pexels-photo-1067677.jpeg", "solution": "Neem oil spray, ladybugs", "solution_te": "వేప నూనె స్ప్రే, లేడీబగ్స్"},
    {"id": "p2", "category": "Moths", "category_te": "చిమ్మటలు", "name": "Bollworm", "name_te": "బోల్‌వార్మ్", "description": "Damages cotton and vegetable crops", "description_te": "పత్తి మరియు కూరగాయల పంటలను నష్టపరుస్తుంది", "image": "https://images.pexels.com/photos/1067674/pexels-photo-1067674.jpeg", "solution": "Pheromone traps, Bt spray", "solution_te": "ఫెరోమోన్ ట్రాప్‌లు, Bt స్ప్రే"},
    {"id": "p3", "category": "Caterpillars", "category_te": "గొంగళి పురుగులు", "name": "Army Worm", "name_te": "ఆర్మీ వార్మ్", "description": "Destroys leaves and young plants", "description_te": "ఆకులు మరియు చిన్న మొక్కలను నాశనం చేస్తుంది", "image": "https://images.pexels.com/photos/1067678/pexels-photo-1067678.jpeg", "solution": "Hand picking, neem extract", "solution_te": "చేతితో ఏరివేయడం, వేప సారం"},
    {"id": "p4", "category": "Beetles", "category_te": "బీటిల్స్", "name": "Flea Beetle", "name_te": "ఫ్లీ బీటిల్", "description": "Creates small holes in leaves", "description_te": "ఆకులలో చిన్న రంధ్రాలు చేస్తుంది", "image": "https://images.pexels.com/photos/1067679/pexels-photo-1067679.jpeg", "solution": "Sticky traps, garlic spray", "solution_te": "స్టిక్కీ ట్రాప్‌లు, వెల్లుల్లి స్ప్రే"},
    {"id": "p5", "category": "Weevils", "category_te": "వీవిల్స్", "name": "Rice Weevil", "name_te": "వరి వీవిల్", "description": "Attacks stored grains", "description_te": "నిల్వ చేసిన ధాన్యాలపై దాడి చేస్తుంది", "image": "https://images.pexels.com/photos/1067680/pexels-photo-1067680.jpeg", "solution": "Proper storage, sun drying", "solution_te": "సరైన నిల్వ, ఎండబెట్టడం"}
]

INFECTIONS_DATA = [
    {"id": "i1", "name": "Anthracnose", "name_te": "ఆంథ్రాక్నోస్", "affected_crops": "Chilli, Mango, Papaya", "affected_crops_te": "మిరప, మామిడి, బొప్పాయి", "symptoms": "Dark sunken spots on fruits and leaves", "symptoms_te": "పండ్లు మరియు ఆకులపై నల్ల గుంతలు", "image": "https://images.pexels.com/photos/4750274/pexels-photo-4750274.jpeg", "treatment": "Copper fungicide, remove infected parts", "treatment_te": "రాగి శిలీంద్రనాశిని, సోకిన భాగాలను తొలగించండి"},
    {"id": "i2", "name": "Blight", "name_te": "బ్లైట్", "affected_crops": "Potato, Tomato, Chilli", "affected_crops_te": "బంగాళాదుంప, టమాటా, మిరప", "symptoms": "Brown patches spreading rapidly", "symptoms_te": "గోధుమ రంగు మచ్చలు వేగంగా వ్యాపించడం", "image": "https://images.pexels.com/photos/4750275/pexels-photo-4750275.jpeg", "treatment": "Mancozeb spray, crop rotation", "treatment_te": "మాంకోజెబ్ స్ప్రే, పంట మార్పిడి"},
    {"id": "i3", "name": "Chilli Leaf Curl Virus", "name_te": "మిరప ఆకు ముడత వైరస్", "affected_crops": "Chilli", "affected_crops_te": "మిరప", "symptoms": "Curling and yellowing of leaves", "symptoms_te": "ఆకులు ముడుచుకోవడం మరియు పసుపు రంగులోకి మారడం", "image": "https://images.pexels.com/photos/4750276/pexels-photo-4750276.jpeg", "treatment": "Control whitefly vectors, resistant varieties", "treatment_te": "వైట్‌ఫ్లై వెక్టర్‌లను నియంత్రించండి, నిరోధక రకాలు"},
    {"id": "i4", "name": "Tomato Yellow Leaf Curl", "name_te": "టమాటా పసుపు ఆకు ముడత", "affected_crops": "Tomato", "affected_crops_te": "టమాటా", "symptoms": "Upward curling, yellowing, stunted growth", "symptoms_te": "పైకి ముడుచుకోవడం, పసుపు, ఎదుగుదల లేకపోవడం", "image": "https://images.pexels.com/photos/4750277/pexels-photo-4750277.jpeg", "treatment": "Insect nets, remove infected plants", "treatment_te": "కీటక వలలు, సోకిన మొక్కలను తొలగించండి"},
    {"id": "i5", "name": "Papaya Ring Spot Virus", "name_te": "బొప్పాయి రింగ్ స్పాట్ వైరస్", "affected_crops": "Papaya, Cucurbits", "affected_crops_te": "బొప్పాయి, కుకుర్బిట్స్", "symptoms": "Ring-like spots on fruits", "symptoms_te": "పండ్లపై వలయాకార మచ్చలు", "image": "https://images.pexels.com/photos/4750278/pexels-photo-4750278.jpeg", "treatment": "Cross-protection, resistant varieties", "treatment_te": "క్రాస్-ప్రొటెక్షన్, నిరోధక రకాలు"},
    {"id": "i6", "name": "Okra Yellow Vein Mosaic", "name_te": "బెండ పసుపు సిర మొజాయిక్", "affected_crops": "Okra", "affected_crops_te": "బెండ", "symptoms": "Yellow veins, reduced yield", "symptoms_te": "పసుపు సిరలు, తగ్గిన దిగుబడి", "image": "https://images.pexels.com/photos/4750279/pexels-photo-4750279.jpeg", "treatment": "Control whitefly, use tolerant varieties", "treatment_te": "వైట్‌ఫ్లై నియంత్రణ, సహన రకాలు ఉపయోగించండి"},
    {"id": "i7", "name": "Eggplant Mosaic Virus", "name_te": "వంకాయ మొజాయిక్ వైరస్", "affected_crops": "Eggplant", "affected_crops_te": "వంకాయ", "symptoms": "Mottled leaves, deformed fruits", "symptoms_te": "మచ్చల ఆకులు, వికృత పండ్లు", "image": "https://images.pexels.com/photos/4750280/pexels-photo-4750280.jpeg", "treatment": "Aphid control, certified seeds", "treatment_te": "పేను నియంత్రణ, సర్టిఫైడ్ విత్తనాలు"}
]

NUTRIENTS_DATA = {
    "deficiencies": [
        {"id": "n1", "nutrient": "Nitrogen (N)", "nutrient_te": "నత్రజని (N)", "symptoms": "Yellowing of older leaves, stunted growth", "symptoms_te": "పాత ఆకులు పసుపు, ఎదుగుదల ఆగిపోవడం", "solution": "Urea, compost, green manure", "solution_te": "యూరియా, కంపోస్ట్, పచ్చి ఎరువు"},
        {"id": "n2", "nutrient": "Phosphorus (P)", "nutrient_te": "భాస్వరం (P)", "symptoms": "Purple coloring on leaves, poor root development", "symptoms_te": "ఆకులపై ఊదా రంగు, వేర్ల అభివృద్ధి తక్కువ", "solution": "DAP, bone meal, rock phosphate", "solution_te": "DAP, ఎముక పొడి, రాక్ ఫాస్ఫేట్"},
        {"id": "n3", "nutrient": "Potassium (K)", "nutrient_te": "పొటాషియం (K)", "symptoms": "Brown edges on leaves, weak stems", "symptoms_te": "ఆకుల అంచులు గోధుమ రంగు, బలహీన కాండాలు", "solution": "MOP, wood ash, banana peels", "solution_te": "MOP, కట్టెల బూడిద, అరటి తొక్కలు"},
        {"id": "n4", "nutrient": "Calcium (Ca)", "nutrient_te": "కాల్షియం (Ca)", "symptoms": "Blossom end rot, distorted new growth", "symptoms_te": "పువ్వు చివర కుళ్ళు, వికృత కొత్త పెరుగుదల", "solution": "Lime, gypsum, eggshells", "solution_te": "సున్నం, జిప్సం, గుడ్డు పెంకులు"},
        {"id": "n5", "nutrient": "Magnesium (Mg)", "nutrient_te": "మెగ్నీషియం (Mg)", "symptoms": "Interveinal chlorosis on older leaves", "symptoms_te": "పాత ఆకులపై సిరల మధ్య పసుపు", "solution": "Epsom salt, dolomite", "solution_te": "ఎప్సమ్ ఉప్పు, డోలమైట్"},
        {"id": "n6", "nutrient": "Sulfur (S)", "nutrient_te": "గంధకం (S)", "symptoms": "Yellowing of young leaves", "symptoms_te": "చిన్న ఆకులు పసుపు", "solution": "Gypsum, ammonium sulfate", "solution_te": "జిప్సం, అమ్మోనియం సల్ఫేట్"},
        {"id": "n7", "nutrient": "Iron (Fe)", "nutrient_te": "ఇనుము (Fe)", "symptoms": "Interveinal chlorosis on young leaves", "symptoms_te": "చిన్న ఆకులపై సిరల మధ్య పసుపు", "solution": "Iron chelate, ferrous sulfate", "solution_te": "ఐరన్ చీలేట్, ఫెర్రస్ సల్ఫేట్"},
        {"id": "n8", "nutrient": "Zinc (Zn)", "nutrient_te": "జింక్ (Zn)", "symptoms": "Small leaves, shortened internodes", "symptoms_te": "చిన్న ఆకులు, తక్కువ కణుపుల మధ్య దూరం", "solution": "Zinc sulfate spray", "solution_te": "జింక్ సల్ఫేట్ స్ప్రే"}
    ]
}

@api_router.get("/spin/seeds")
async def get_seeds():
    return SEEDS_DATA

@api_router.get("/spin/pests")
async def get_pests():
    return PESTS_DATA

@api_router.get("/spin/infections")
async def get_infections():
    return INFECTIONS_DATA

@api_router.get("/spin/nutrients")
async def get_nutrients():
    return NUTRIENTS_DATA

# ============= AI DIAGNOSIS ROUTES =============

@api_router.post("/diagnosis/analyze")
async def analyze_crop_image(file: UploadFile = File(...), language: str = "en", farmer: dict = Depends(get_current_farmer)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    # Check subscription
    if not farmer.get("subscription") and not farmer.get("carbon_credits_enrolled"):
        raise HTTPException(status_code=403, detail="Active subscription required for diagnosis")
    
    # Read and encode image
    content = await file.read()
    base64_image = base64.b64encode(content).decode('utf-8')
    
    # Determine language for response
    lang_instruction = "Respond in Telugu language." if language == "te" else "Respond in English."
    
    system_prompt = f"""You are an expert agricultural scientist specializing in crop diseases, pests, and nutrient deficiencies. 
Analyze the uploaded crop image and provide:
1. Identified Problem: What disease, pest, or deficiency is visible
2. Severity: Low/Medium/High
3. Affected Crop: If identifiable
4. Symptoms Observed: List visible symptoms
5. Recommended Treatment: Natural/organic solutions first, then chemical if necessary
6. Prevention Tips: How to prevent this in future

{lang_instruction}
Format your response clearly with these headings."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"diagnosis_{farmer['mobile']}_{uuid.uuid4().hex[:8]}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        image_content = ImageContent(image_base64=base64_image)
        user_message = UserMessage(
            text="Please analyze this crop image and identify any diseases, pests, or nutrient deficiencies.",
            image_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Save diagnosis to database
        diagnosis_doc = {
            "id": str(uuid.uuid4()),
            "farmer_mobile": farmer["mobile"],
            "diagnosis": response,
            "language": language,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.diagnoses.insert_one(diagnosis_doc)
        
        return {"diagnosis": response, "id": diagnosis_doc["id"]}
    except Exception as e:
        logger.error(f"Diagnosis error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@api_router.get("/diagnosis/history")
async def get_diagnosis_history(farmer: dict = Depends(get_current_farmer)):
    diagnoses = await db.diagnoses.find(
        {"farmer_mobile": farmer["mobile"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return diagnoses

# ============= CONSULTATION ROUTES =============

@api_router.post("/consultation/request")
async def create_consultation_request(data: ConsultationRequest, farmer: dict = Depends(get_current_farmer)):
    if not farmer.get("subscription") and not farmer.get("carbon_credits_enrolled"):
        raise HTTPException(status_code=403, detail="Active subscription required for consultation")
    
    consultation_doc = {
        "id": str(uuid.uuid4()),
        "farmer_mobile": farmer["mobile"],
        "farmer_name": farmer["name"],
        "crop_type": data.crop_type,
        "extent_acres": data.extent_acres,
        "issue_description": data.issue_description,
        "preferred_language": data.preferred_language,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.consultations.insert_one(consultation_doc)
    return {"message": "Consultation request submitted", "id": consultation_doc["id"]}

@api_router.get("/consultation/requests")
async def get_consultation_requests(farmer: dict = Depends(get_current_farmer)):
    requests = await db.consultations.find(
        {"farmer_mobile": farmer["mobile"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(20)
    return requests

# ============= HEALTH CHECK =============

@api_router.get("/")
async def root():
    return {"message": "OCF-SPIN API Running", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
