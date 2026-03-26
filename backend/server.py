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
if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET and not RAZORPAY_KEY_ID.startswith('rzp_test_demo'):
    try:
        razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
    except Exception as e:
        pass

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
    land_type: str

class PreviousCrop(BaseModel):
    category: str
    crop_name: str
    farming_method: str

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
    plan_type: str

class PaymentVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

class ConsultationRequest(BaseModel):
    crop_type: str
    extent_acres: float
    issue_description: str
    preferred_language: str = "en"

class PrecautionUpdate(BaseModel):
    precautions: str
    precautions_te: str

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
        "is_admin": data.mobile == "9999999999",  # Admin mobile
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
        "price": 250000,
        "duration_days": 365,
        "features": ["Crop practice sheet", "Group training sessions", "SPIN knowledge access"],
        "features_te": ["పంట అభ్యాస పత్రం", "గ్రూప్ శిక్షణ సెషన్లు", "SPIN జ్ఞానం యాక్సెస్"]
    },
    "carbon_credits": {
        "name": "Carbon Credits Climate Program",
        "name_te": "కార్బన్ క్రెడిట్స్ క్లైమేట్ ప్రోగ్రామ్",
        "price": 500000,
        "duration_days": None,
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
    
    if not razorpay_client or data.razorpay_order_id.startswith("order_demo_"):
        pass
    else:
        try:
            razorpay_client.utility.verify_payment_signature({
                "razorpay_order_id": data.razorpay_order_id,
                "razorpay_payment_id": data.razorpay_payment_id,
                "razorpay_signature": data.razorpay_signature
            })
        except Exception:
            raise HTTPException(status_code=400, detail="Payment verification failed")
    
    await db.orders.update_one(
        {"id": data.razorpay_order_id},
        {"$set": {"status": "paid", "payment_id": data.razorpay_payment_id}}
    )
    
    plan_type = order["plan_type"]
    plan = SUBSCRIPTION_PLANS[plan_type]
    
    if plan_type == "group_classes":
        expiry = datetime.now(timezone.utc) + timedelta(days=plan["duration_days"])
        await db.farmers.update_one(
            {"mobile": farmer["mobile"]},
            {"$set": {"subscription": {"plan": plan_type, "expires_at": expiry.isoformat(), "active": True}}}
        )
    else:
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

# ============= CROP ISSUES DATABASE =============

# Comprehensive crop issues by stage - Admin can update precautions
CROP_STAGES = ["seed_treatment", "nursery", "transplanting", "vegetative", "flowering", "fruiting", "harvesting"]
CROP_STAGES_TE = ["విత్తన శుద్ధి", "నర్సరీ", "నాటడం", "వృద్ధి దశ", "పూత దశ", "కాయ దశ", "కోత దశ"]

# Default crop issues data - stored in MongoDB for admin editing
DEFAULT_CROP_ISSUES = [
    # Rice
    {
        "id": "rice",
        "crop_name": "Rice",
        "crop_name_te": "వరి",
        "category": "cereals",
        "stages": [
            {
                "stage": "seed_treatment",
                "stage_te": "విత్తన శుద్ధి",
                "issues": [
                    {"issue": "Seed-borne diseases", "issue_te": "విత్తన వ్యాధులు", "symptoms": "Poor germination, seedling rot", "symptoms_te": "మొలకెత్తకపోవడం, మొలక కుళ్ళు"},
                    {"issue": "Fungal infection risk", "issue_te": "శిలీంద్ర సంక్రమణ ప్రమాదం", "symptoms": "Discolored seeds", "symptoms_te": "రంగు మారిన విత్తనాలు"}
                ],
                "precautions": "Treat seeds with Carbendazim 2g/kg or Trichoderma 4g/kg. Use certified seeds only.",
                "precautions_te": "విత్తనాలను కార్బెండజిమ్ 2గ్రా/కిలో లేదా ట్రైకోడెర్మా 4గ్రా/కిలోతో శుద్ధి చేయండి. సర్టిఫైడ్ విత్తనాలు మాత్రమే వాడండి."
            },
            {
                "stage": "nursery",
                "stage_te": "నర్సరీ",
                "issues": [
                    {"issue": "Damping off", "issue_te": "డంపింగ్ ఆఫ్", "symptoms": "Seedlings fall over, stem rot at base", "symptoms_te": "మొలకలు పడిపోవడం, కాండం అడుగున కుళ్ళు"},
                    {"issue": "Brown spot", "issue_te": "గోధుమ మచ్చ", "symptoms": "Brown oval spots on leaves", "symptoms_te": "ఆకులపై గోధుమ అండాకార మచ్చలు"}
                ],
                "precautions": "Maintain proper drainage. Apply Pseudomonas 10g/L as drench. Avoid overcrowding.",
                "precautions_te": "సరైన నీటి పారుదల నిర్వహించండి. సూడోమోనాస్ 10గ్రా/లీ డ్రెంచ్ వేయండి. రద్దీ నివారించండి."
            },
            {
                "stage": "vegetative",
                "stage_te": "వృద్ధి దశ",
                "issues": [
                    {"issue": "Stem borer", "issue_te": "కాండం తొలిచే పురుగు", "symptoms": "Dead hearts, holes in stems", "symptoms_te": "చచ్చిన మొగ్గలు, కాండంలో రంధ్రాలు"},
                    {"issue": "Leaf folder", "issue_te": "ఆకు ముడిచే పురుగు", "symptoms": "Rolled leaves with larvae inside", "symptoms_te": "లార్వాలతో ముడిచిన ఆకులు"},
                    {"issue": "BPH (Brown Plant Hopper)", "issue_te": "గోధుమ మొక్క దూకుడు", "symptoms": "Hopper burn, yellowing", "symptoms_te": "హాపర్ బర్న్, పసుపు"}
                ],
                "precautions": "Install pheromone traps. Release Trichogramma cards 5/acre. Spray neem oil 5ml/L. Maintain field bunds clean.",
                "precautions_te": "ఫెరోమోన్ ట్రాప్‌లు పెట్టండి. ట్రైకోగ్రామా కార్డులు 5/ఎకరం విడుదల చేయండి. వేప నూనె 5ml/L స్ప్రే చేయండి. పొలం గట్లు శుభ్రంగా ఉంచండి."
            },
            {
                "stage": "flowering",
                "stage_te": "పూత దశ",
                "issues": [
                    {"issue": "Blast disease", "issue_te": "బ్లాస్ట్ వ్యాధి", "symptoms": "Diamond shaped lesions, neck rot", "symptoms_te": "వజ్రాకార గాయాలు, మెడ కుళ్ళు"},
                    {"issue": "Sheath blight", "issue_te": "షీత్ బ్లైట్", "symptoms": "Oval lesions on sheath", "symptoms_te": "షీత్ పై అండాకార గాయాలు"}
                ],
                "precautions": "Spray Tricyclazole 0.6g/L for blast. Apply Hexaconazole 2ml/L for sheath blight. Avoid excess nitrogen.",
                "precautions_te": "బ్లాస్ట్ కోసం ట్రైసైక్లజోల్ 0.6గ్రా/L స్ప్రే చేయండి. షీత్ బ్లైట్ కోసం హెక్సాకోనజోల్ 2ml/L వేయండి. అధిక నత్రజని నివారించండి."
            },
            {
                "stage": "fruiting",
                "stage_te": "కాయ దశ",
                "issues": [
                    {"issue": "False smut", "issue_te": "తప్పుడు మసి", "symptoms": "Green/yellow spore balls on grains", "symptoms_te": "గింజలపై ఆకుపచ్చ/పసుపు బీజ బంతులు"},
                    {"issue": "Grain discoloration", "issue_te": "గింజ రంగు మారడం", "symptoms": "Discolored grains", "symptoms_te": "రంగు మారిన గింజలు"}
                ],
                "precautions": "Spray Propiconazole 1ml/L. Ensure proper water management. Harvest at right moisture content.",
                "precautions_te": "ప్రోపికోనజోల్ 1ml/L స్ప్రే చేయండి. సరైన నీటి నిర్వహణ చేయండి. సరైన తేమలో కోయండి."
            }
        ]
    },
    # Chilli
    {
        "id": "chilli",
        "crop_name": "Chilli",
        "crop_name_te": "మిరప",
        "category": "vegetables",
        "stages": [
            {
                "stage": "seed_treatment",
                "stage_te": "విత్తన శుద్ధి",
                "issues": [
                    {"issue": "Anthracnose", "issue_te": "ఆంథ్రాక్నోస్", "symptoms": "Seed-borne infection", "symptoms_te": "విత్తన వ్యాధి"},
                    {"issue": "Bacterial wilt", "issue_te": "బాక్టీరియల్ విల్ట్", "symptoms": "Sudden wilting", "symptoms_te": "అకస్మాత్తుగా వాడిపోవడం"}
                ],
                "precautions": "Treat seeds with Trichoderma viride 4g/kg + Pseudomonas 10g/kg. Hot water treatment at 52°C for 30 min.",
                "precautions_te": "విత్తనాలను ట్రైకోడెర్మా విరిడే 4గ్రా/కిలో + సూడోమోనాస్ 10గ్రా/కిలోతో శుద్ధి చేయండి. 52°C వేడి నీటిలో 30 నిమిషాలు ముంచండి."
            },
            {
                "stage": "nursery",
                "stage_te": "నర్సరీ",
                "issues": [
                    {"issue": "Damping off", "issue_te": "డంపింగ్ ఆఫ్", "symptoms": "Seedling collapse", "symptoms_te": "మొలకలు పడిపోవడం"},
                    {"issue": "Leaf curl", "issue_te": "ఆకు ముడత", "symptoms": "Curled leaves, stunted growth", "symptoms_te": "ముడిచిన ఆకులు, ఎదుగుదల ఆగడం"}
                ],
                "precautions": "Use raised nursery beds. Drench with Copper oxychloride 3g/L. Install yellow sticky traps for whitefly.",
                "precautions_te": "ఎత్తైన నర్సరీ మడులు వాడండి. కాపర్ ఆక్సీక్లోరైడ్ 3గ్రా/L డ్రెంచ్ చేయండి. వైట్‌ఫ్లై కోసం పసుపు స్టిక్కీ ట్రాప్‌లు పెట్టండి."
            },
            {
                "stage": "vegetative",
                "stage_te": "వృద్ధి దశ",
                "issues": [
                    {"issue": "Thrips", "issue_te": "త్రిప్స్", "symptoms": "Silvery patches, leaf curling", "symptoms_te": "వెండి మచ్చలు, ఆకు ముడత"},
                    {"issue": "Mites", "issue_te": "మైట్స్", "symptoms": "Downward leaf curl, bronzing", "symptoms_te": "ఆకులు క్రిందికి ముడుచుకోవడం, కంచు రంగు"},
                    {"issue": "Aphids", "issue_te": "పేనులు", "symptoms": "Honeydew, sooty mold", "symptoms_te": "తేనె రసం, నల్ల బూజు"}
                ],
                "precautions": "Spray Fipronil 2ml/L for thrips. Apply Abamectin 0.5ml/L for mites. Use neem oil 5ml/L weekly.",
                "precautions_te": "త్రిప్స్ కోసం ఫిప్రోనిల్ 2ml/L స్ప్రే చేయండి. మైట్స్ కోసం అబామెక్టిన్ 0.5ml/L వేయండి. వారానికి వేప నూనె 5ml/L వాడండి."
            },
            {
                "stage": "flowering",
                "stage_te": "పూత దశ",
                "issues": [
                    {"issue": "Flower drop", "issue_te": "పూలు రాలడం", "symptoms": "Excessive flower shedding", "symptoms_te": "అధికంగా పూలు రాలడం"},
                    {"issue": "Fruit borer", "issue_te": "కాయ తొలిచే పురుగు", "symptoms": "Holes in fruits", "symptoms_te": "కాయలలో రంధ్రాలు"}
                ],
                "precautions": "Spray NAA 20ppm to prevent flower drop. Install pheromone traps for fruit borer. Spray Spinosad 0.3ml/L.",
                "precautions_te": "పూలు రాలకుండా NAA 20ppm స్ప్రే చేయండి. కాయ తొలిచే పురుగు కోసం ఫెరోమోన్ ట్రాప్‌లు పెట్టండి. స్పినోసాడ్ 0.3ml/L స్ప్రే చేయండి."
            },
            {
                "stage": "fruiting",
                "stage_te": "కాయ దశ",
                "issues": [
                    {"issue": "Anthracnose (Die back)", "issue_te": "ఆంథ్రాక్నోస్ (డై బ్యాక్)", "symptoms": "Sunken spots on fruits, branch drying", "symptoms_te": "కాయలపై గుంతలు, కొమ్మలు ఎండిపోవడం"},
                    {"issue": "Powdery mildew", "issue_te": "బూడిద తెగులు", "symptoms": "White powder on leaves", "symptoms_te": "ఆకులపై తెల్ల పొడి"}
                ],
                "precautions": "Spray Mancozeb 2.5g/L + Carbendazim 1g/L for anthracnose. Apply Sulphur 2g/L for powdery mildew. Remove infected parts.",
                "precautions_te": "ఆంథ్రాక్నోస్ కోసం మాంకోజెబ్ 2.5గ్రా/L + కార్బెండజిమ్ 1గ్రా/L స్ప్రే చేయండి. బూడిద తెగులు కోసం సల్ఫర్ 2గ్రా/L వేయండి. సోకిన భాగాలు తీసేయండి."
            }
        ]
    },
    # Tomato
    {
        "id": "tomato",
        "crop_name": "Tomato",
        "crop_name_te": "టమాటా",
        "category": "vegetables",
        "stages": [
            {
                "stage": "seed_treatment",
                "stage_te": "విత్తన శుద్ధి",
                "issues": [
                    {"issue": "Early blight", "issue_te": "ముందస్తు బ్లైట్", "symptoms": "Seed-borne fungus", "symptoms_te": "విత్తన శిలీంద్రం"}
                ],
                "precautions": "Treat with Thiram 3g/kg. Use disease-free certified seeds.",
                "precautions_te": "థైరమ్ 3గ్రా/కిలోతో శుద్ధి చేయండి. వ్యాధి రహిత సర్టిఫైడ్ విత్తనాలు వాడండి."
            },
            {
                "stage": "nursery",
                "stage_te": "నర్సరీ",
                "issues": [
                    {"issue": "Damping off", "issue_te": "డంపింగ్ ఆఫ్", "symptoms": "Seedling death", "symptoms_te": "మొలకలు చనిపోవడం"},
                    {"issue": "Leaf curl virus", "issue_te": "ఆకు ముడత వైరస్", "symptoms": "Upward curling, yellowing", "symptoms_te": "పైకి ముడుచుకోవడం, పసుపు"}
                ],
                "precautions": "Use protrays with sterile media. Install 40 mesh net. Spray Imidacloprid 0.3ml/L for vector control.",
                "precautions_te": "స్టెరైల్ మీడియాతో ప్రోట్రేలు వాడండి. 40 మెష్ నెట్ పెట్టండి. వెక్టర్ నియంత్రణకు ఇమిడాక్లోప్రిడ్ 0.3ml/L స్ప్రే చేయండి."
            },
            {
                "stage": "vegetative",
                "stage_te": "వృద్ధి దశ",
                "issues": [
                    {"issue": "Early blight", "issue_te": "ముందస్తు బ్లైట్", "symptoms": "Concentric rings on leaves", "symptoms_te": "ఆకులపై వలయాలు"},
                    {"issue": "Bacterial wilt", "issue_te": "బాక్టీరియల్ విల్ట్", "symptoms": "Sudden wilting", "symptoms_te": "అకస్మాత్తుగా వాడిపోవడం"},
                    {"issue": "Whitefly", "issue_te": "తెల్ల దోమ", "symptoms": "Yellowing, virus transmission", "symptoms_te": "పసుపు, వైరస్ వ్యాప్తి"}
                ],
                "precautions": "Spray Mancozeb 2.5g/L for blight. Apply Streptocycline 0.5g/L for bacterial issues. Use yellow sticky traps.",
                "precautions_te": "బ్లైట్ కోసం మాంకోజెబ్ 2.5గ్రా/L స్ప్రే చేయండి. బాక్టీరియా సమస్యలకు స్ట్రెప్టోసైక్లిన్ 0.5గ్రా/L వేయండి. పసుపు స్టిక్కీ ట్రాప్‌లు వాడండి."
            },
            {
                "stage": "flowering",
                "stage_te": "పూత దశ",
                "issues": [
                    {"issue": "Fruit borer", "issue_te": "కాయ తొలిచే పురుగు", "symptoms": "Holes in developing fruits", "symptoms_te": "పెరుగుతున్న కాయలలో రంధ్రాలు"},
                    {"issue": "Blossom end rot", "issue_te": "పువ్వు చివర కుళ్ళు", "symptoms": "Black sunken area at blossom end", "symptoms_te": "పువ్వు చివర నల్ల గుంత"}
                ],
                "precautions": "Install pheromone traps 5/acre. Spray Spinosad 0.3ml/L. Apply Calcium chloride 0.5% for blossom end rot.",
                "precautions_te": "ఫెరోమోన్ ట్రాప్‌లు 5/ఎకరం పెట్టండి. స్పినోసాడ్ 0.3ml/L స్ప్రే చేయండి. పువ్వు చివర కుళ్ళు కోసం కాల్షియం క్లోరైడ్ 0.5% వేయండి."
            },
            {
                "stage": "fruiting",
                "stage_te": "కాయ దశ",
                "issues": [
                    {"issue": "Late blight", "issue_te": "ఆలస్య బ్లైట్", "symptoms": "Water-soaked lesions, white mold", "symptoms_te": "నీటి గాయాలు, తెల్ల బూజు"},
                    {"issue": "Fruit cracking", "issue_te": "కాయ పగలడం", "symptoms": "Cracks on fruits", "symptoms_te": "కాయలపై పగుళ్లు"}
                ],
                "precautions": "Spray Metalaxyl + Mancozeb 2.5g/L for late blight. Maintain uniform irrigation to prevent cracking.",
                "precautions_te": "ఆలస్య బ్లైట్ కోసం మెటాలాక్సిల్ + మాంకోజెబ్ 2.5గ్రా/L స్ప్రే చేయండి. పగలకుండా ఏకరీతి నీటిపారుదల ఉంచండి."
            }
        ]
    },
    # Cotton
    {
        "id": "cotton",
        "crop_name": "Cotton",
        "crop_name_te": "పత్తి",
        "category": "other",
        "stages": [
            {
                "stage": "seed_treatment",
                "stage_te": "విత్తన శుద్ధి",
                "issues": [
                    {"issue": "Seedling diseases", "issue_te": "మొలక వ్యాధులు", "symptoms": "Poor germination", "symptoms_te": "మొలకెత్తకపోవడం"}
                ],
                "precautions": "Treat with Imidacloprid 5ml/kg + Thiram 3g/kg. Use Bt cotton seeds from authorized dealers.",
                "precautions_te": "ఇమిడాక్లోప్రిడ్ 5ml/కిలో + థైరమ్ 3గ్రా/కిలోతో శుద్ధి చేయండి. అధీకృత డీలర్ల నుండి Bt పత్తి విత్తనాలు వాడండి."
            },
            {
                "stage": "vegetative",
                "stage_te": "వృద్ధి దశ",
                "issues": [
                    {"issue": "Jassids", "issue_te": "జాసిడ్స్", "symptoms": "Leaf yellowing from margins", "symptoms_te": "ఆకుల అంచుల నుండి పసుపు"},
                    {"issue": "Aphids", "issue_te": "పేనులు", "symptoms": "Honeydew, sooty mold", "symptoms_te": "తేనె రసం, నల్ల బూజు"},
                    {"issue": "Whitefly", "issue_te": "తెల్ల దోమ", "symptoms": "Sticky leaves, leaf curl virus", "symptoms_te": "జిగురు ఆకులు, ఆకు ముడత వైరస్"}
                ],
                "precautions": "Spray Flonicamid 0.3g/L for sucking pests. Install yellow sticky traps. Apply neem oil 5ml/L.",
                "precautions_te": "పీల్చే పురుగులకు ఫ్లోనికామైడ్ 0.3గ్రా/L స్ప్రే చేయండి. పసుపు స్టిక్కీ ట్రాప్‌లు పెట్టండి. వేప నూనె 5ml/L వేయండి."
            },
            {
                "stage": "flowering",
                "stage_te": "పూత దశ",
                "issues": [
                    {"issue": "Pink bollworm", "issue_te": "గులాబీ బోల్‌వార్మ్", "symptoms": "Rosette flowers, damaged bolls", "symptoms_te": "రోజెట్ పూలు, దెబ్బతిన్న బాల్స్"},
                    {"issue": "American bollworm", "issue_te": "అమెరికన్ బోల్‌వార్మ్", "symptoms": "Holes in bolls", "symptoms_te": "బాల్స్‌లో రంధ్రాలు"}
                ],
                "precautions": "Install pheromone traps 5/acre at flowering. Release Trichogramma 1.5 lakh/acre. Spray Quinalphos 2ml/L if needed.",
                "precautions_te": "పూతలో ఫెరోమోన్ ట్రాప్‌లు 5/ఎకరం పెట్టండి. ట్రైకోగ్రామా 1.5 లక్షలు/ఎకరం విడుదల చేయండి. అవసరమైతే క్వినాల్ఫాస్ 2ml/L స్ప్రే చేయండి."
            },
            {
                "stage": "fruiting",
                "stage_te": "కాయ దశ",
                "issues": [
                    {"issue": "Boll rot", "issue_te": "బాల్ కుళ్ళు", "symptoms": "Rotting bolls", "symptoms_te": "కుళ్ళిన బాల్స్"},
                    {"issue": "Mealy bug", "issue_te": "మీలీ బగ్", "symptoms": "White cottony masses", "symptoms_te": "తెల్ల దూది గుట్టలు"}
                ],
                "precautions": "Spray Copper oxychloride 3g/L for boll rot. Apply Profenophos 2ml/L for mealy bug. Maintain field hygiene.",
                "precautions_te": "బాల్ కుళ్ళు కోసం కాపర్ ఆక్సీక్లోరైడ్ 3గ్రా/L స్ప్రే చేయండి. మీలీ బగ్ కోసం ప్రొఫెనోఫాస్ 2ml/L వేయండి. పొలం పరిశుభ్రత పాటించండి."
            }
        ]
    },
    # Groundnut
    {
        "id": "groundnut",
        "crop_name": "Groundnut",
        "crop_name_te": "వేరుశెనగ",
        "category": "oil_seeds",
        "stages": [
            {
                "stage": "seed_treatment",
                "stage_te": "విత్తన శుద్ధి",
                "issues": [
                    {"issue": "Collar rot", "issue_te": "కాలర్ కుళ్ళు", "symptoms": "Rotting at collar region", "symptoms_te": "కాలర్ ప్రాంతంలో కుళ్ళు"},
                    {"issue": "Aflatoxin risk", "issue_te": "అఫ్లాటాక్సిన్ ప్రమాదం", "symptoms": "Seed contamination", "symptoms_te": "విత్తన కలుషితం"}
                ],
                "precautions": "Treat with Trichoderma 4g/kg + Carbendazim 2g/kg. Use fresh seeds with >70% germination.",
                "precautions_te": "ట్రైకోడెర్మా 4గ్రా/కిలో + కార్బెండజిమ్ 2గ్రా/కిలోతో శుద్ధి చేయండి. 70% పైన మొలకెత్తే తాజా విత్తనాలు వాడండి."
            },
            {
                "stage": "vegetative",
                "stage_te": "వృద్ధి దశ",
                "issues": [
                    {"issue": "Tikka disease", "issue_te": "టిక్కా వ్యాధి", "symptoms": "Circular spots on leaves", "symptoms_te": "ఆకులపై వృత్తాకార మచ్చలు"},
                    {"issue": "Leaf miner", "issue_te": "ఆకు తొలిచే పురుగు", "symptoms": "Serpentine mines on leaves", "symptoms_te": "ఆకులపై పాము వంటి గుర్తులు"}
                ],
                "precautions": "Spray Mancozeb 2.5g/L for tikka. Apply Triazophos 2ml/L for leaf miner. Maintain proper spacing.",
                "precautions_te": "టిక్కా కోసం మాంకోజెబ్ 2.5గ్రా/L స్ప్రే చేయండి. ఆకు తొలిచే పురుగుకు ట్రయాజోఫాస్ 2ml/L వేయండి. సరైన దూరం పాటించండి."
            },
            {
                "stage": "flowering",
                "stage_te": "పూత దశ",
                "issues": [
                    {"issue": "Thrips", "issue_te": "త్రిప్స్", "symptoms": "Silvery patches, reduced flowering", "symptoms_te": "వెండి మచ్చలు, తక్కువ పూత"},
                    {"issue": "Red hairy caterpillar", "issue_te": "ఎర్ర వెంట్రుక గొంగళి", "symptoms": "Defoliation", "symptoms_te": "ఆకులు తినేయడం"}
                ],
                "precautions": "Spray Fipronil 2ml/L for thrips. Hand-pick caterpillars. Use light traps at night.",
                "precautions_te": "త్రిప్స్ కోసం ఫిప్రోనిల్ 2ml/L స్ప్రే చేయండి. గొంగళి పురుగులను చేతితో ఏరేయండి. రాత్రి లైట్ ట్రాప్‌లు వాడండి."
            },
            {
                "stage": "fruiting",
                "stage_te": "కాయ దశ",
                "issues": [
                    {"issue": "Pod rot", "issue_te": "పాడ్ కుళ్ళు", "symptoms": "Rotting pods underground", "symptoms_te": "నేలలో కాయలు కుళ్ళడం"},
                    {"issue": "White grub", "issue_te": "తెల్ల పురుగు", "symptoms": "Damaged roots and pods", "symptoms_te": "దెబ్బతిన్న వేర్లు, కాయలు"}
                ],
                "precautions": "Apply gypsum 200kg/acre at pegging. Use Chlorpyriphos 2ml/L soil drench for white grub. Ensure proper drainage.",
                "precautions_te": "పెగ్గింగ్ సమయంలో జిప్సం 200కిలో/ఎకరం వేయండి. తెల్ల పురుగుకు క్లోర్పైరిఫాస్ 2ml/L నేల డ్రెంచ్ చేయండి. సరైన నీటి పారుదల ఉంచండి."
            }
        ]
    }
]

@api_router.get("/crop-issues")
async def get_all_crop_issues():
    """Get all crops with their issues - for dropdown selection"""
    crops = await db.crop_issues.find({}, {"_id": 0}).to_list(100)
    if not crops:
        # Initialize with default data
        await db.crop_issues.insert_many(DEFAULT_CROP_ISSUES)
        crops = DEFAULT_CROP_ISSUES
    return crops

@api_router.get("/crop-issues/{crop_id}")
async def get_crop_issues(crop_id: str):
    """Get issues for a specific crop"""
    crop = await db.crop_issues.find_one({"id": crop_id}, {"_id": 0})
    if not crop:
        # Try to find in default data
        for c in DEFAULT_CROP_ISSUES:
            if c["id"] == crop_id:
                await db.crop_issues.insert_one(c)
                return c
        raise HTTPException(status_code=404, detail="Crop not found")
    return crop

@api_router.get("/crop-issues/{crop_id}/stage/{stage}")
async def get_crop_stage_issues(crop_id: str, stage: str):
    """Get issues for a specific crop stage"""
    crop = await db.crop_issues.find_one({"id": crop_id}, {"_id": 0})
    if not crop:
        for c in DEFAULT_CROP_ISSUES:
            if c["id"] == crop_id:
                crop = c
                break
    if not crop:
        raise HTTPException(status_code=404, detail="Crop not found")
    
    for s in crop.get("stages", []):
        if s["stage"] == stage:
            return s
    raise HTTPException(status_code=404, detail="Stage not found")

@api_router.put("/crop-issues/{crop_id}/stage/{stage}/precautions")
async def update_precautions(crop_id: str, stage: str, data: PrecautionUpdate, farmer: dict = Depends(get_current_farmer)):
    """Update precautions for a crop stage - Admin only"""
    if not farmer.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.crop_issues.update_one(
        {"id": crop_id, "stages.stage": stage},
        {"$set": {
            "stages.$.precautions": data.precautions,
            "stages.$.precautions_te": data.precautions_te
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Crop or stage not found")
    
    return {"status": "success", "message": "Precautions updated"}

@api_router.get("/crop-categories")
async def get_crop_categories():
    """Get all crop categories"""
    return {
        "categories": [
            {"value": "cereals", "label": "Cereals", "label_te": "తృణధాన్యాలు"},
            {"value": "pulses", "label": "Pulses", "label_te": "పప్పులు"},
            {"value": "oil_seeds", "label": "Oil Seeds", "label_te": "నూనె గింజలు"},
            {"value": "vegetables", "label": "Vegetables", "label_te": "కూరగాయలు"},
            {"value": "fruits", "label": "Fruits", "label_te": "పండ్లు"},
            {"value": "flowers", "label": "Flower Crops", "label_te": "పూల పంటలు"},
            {"value": "other", "label": "Other", "label_te": "ఇతరాలు"}
        ],
        "stages": [
            {"value": "seed_treatment", "label": "Seed Treatment", "label_te": "విత్తన శుద్ధి"},
            {"value": "nursery", "label": "Nursery", "label_te": "నర్సరీ"},
            {"value": "transplanting", "label": "Transplanting", "label_te": "నాటడం"},
            {"value": "vegetative", "label": "Vegetative Stage", "label_te": "వృద్ధి దశ"},
            {"value": "flowering", "label": "Flowering Stage", "label_te": "పూత దశ"},
            {"value": "fruiting", "label": "Fruiting Stage", "label_te": "కాయ దశ"},
            {"value": "harvesting", "label": "Harvesting", "label_te": "కోత దశ"}
        ]
    }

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
    return {"message": "OCF-SPIN API Running", "version": "1.1.0"}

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
