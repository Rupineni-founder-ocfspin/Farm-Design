import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Zone 11B Plant Library - Plants that THRIVE in AP/Telangana region
PLANTS_DATA = [
    # FRUIT TREES
    {
        "plant_id": "mango_001",
        "name": "Mango",
        "scientific_name": "Mangifera indica",
        "local_names": {"telugu": "మామిడి (Mamidi)", "hindi": "आम (Aam)"},
        "canopy_diameter": 8.0,
        "recommended_spacing": 10.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "shade", "food_forest_canopy"],
        "thriving_zones": ["10b", "11a", "11b", "12a"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Iconic tropical fruit tree, thrives in hot climates"
    },
    {
        "plant_id": "sapota_001",
        "name": "Sapota",
        "scientific_name": "Manilkara zapota",
        "local_names": {"telugu": "సపోటా (Sapota)", "hindi": "चीकू (Chikoo)"},
        "canopy_diameter": 6.0,
        "recommended_spacing": 8.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "evergreen", "food_forest_midstory"],
        "thriving_zones": ["10b", "11a", "11b", "12a"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Sweet fruit, evergreen canopy, drought tolerant once established"
    },
    {
        "plant_id": "guava_001",
        "name": "Guava",
        "scientific_name": "Psidium guajava",
        "local_names": {"telugu": "జామ (Jama)", "hindi": "अमरूद (Amrud)"},
        "canopy_diameter": 5.0,
        "recommended_spacing": 6.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "fast_growing", "food_forest_understory"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Hardy fruit tree, multiple harvests per year"
    },
    {
        "plant_id": "papaya_001",
        "name": "Papaya",
        "scientific_name": "Carica papaya",
        "local_names": {"telugu": "బొప్పాయి (Boppayi)", "hindi": "पपीता (Papita)"},
        "canopy_diameter": 3.0,
        "recommended_spacing": 3.0,
        "water_needs": "high",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "fast_growing", "short_lived"],
        "thriving_zones": ["10b", "11a", "11b", "12a"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Quick fruit production, ideal for gap filling"
    },
    {
        "plant_id": "coconut_001",
        "name": "Coconut",
        "scientific_name": "Cocos nucifera",
        "local_names": {"telugu": "కొబ్బరి (Kobbari)", "hindi": "नारियल (Nariyal)"},
        "canopy_diameter": 6.0,
        "recommended_spacing": 7.0,
        "water_needs": "high",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "food_forest_canopy", "multipurpose"],
        "thriving_zones": ["10b", "11a", "11b", "12a", "12b"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Versatile palm, provides fruit, oil, fiber"
    },
    {
        "plant_id": "jackfruit_001",
        "name": "Jackfruit",
        "scientific_name": "Artocarpus heterophyllus",
        "local_names": {"telugu": "పనస (Panasa)", "hindi": "कटहल (Kathal)"},
        "canopy_diameter": 10.0,
        "recommended_spacing": 12.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "shade", "food_forest_canopy"],
        "thriving_zones": ["10a", "10b", "11a", "11b", "12a"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Largest tree fruit, dense shade provider"
    },
    {
        "plant_id": "custard_apple_001",
        "name": "Custard Apple",
        "scientific_name": "Annona squamosa",
        "local_names": {"telugu": "సీతాఫలం (Sitaphalamu)", "hindi": "सीताफल (Sitaphal)"},
        "canopy_diameter": 4.0,
        "recommended_spacing": 5.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "drought_tolerant"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Sweet fruit, excellent for dry areas"
    },
    {
        "plant_id": "tamarind_001",
        "name": "Tamarind",
        "scientific_name": "Tamarindus indica",
        "local_names": {"telugu": "చింత (Chinta)", "hindi": "इमली (Imli)"},
        "canopy_diameter": 12.0,
        "recommended_spacing": 15.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "shade", "windbreak", "nitrogen_fixer"],
        "thriving_zones": ["10a", "10b", "11a", "11b", "12a"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Long-lived tree, excellent shade and tangy fruit"
    },
    {
        "plant_id": "amla_001",
        "name": "Indian Gooseberry (Amla)",
        "scientific_name": "Phyllanthus emblica",
        "local_names": {"telugu": "ఉసిరి (Usiri)", "hindi": "आंवला (Amla)"},
        "canopy_diameter": 5.0,
        "recommended_spacing": 6.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "medicinal", "food_forest_midstory"],
        "thriving_zones": ["9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "fruit_tree",
        "is_custom": False,
        "description": "Highly nutritious fruit, medicinal properties"
    },
    {
        "plant_id": "pomegranate_001",
        "name": "Pomegranate",
        "scientific_name": "Punica granatum",
        "local_names": {"telugu": "దానిమ్మ (Danimma)", "hindi": "अनार (Anar)"},
        "canopy_diameter": 3.0,
        "recommended_spacing": 4.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "shrub"],
        "thriving_zones": ["8b", "9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "shrub",
        "is_custom": False,
        "description": "Drought-resistant shrub with antioxidant-rich fruit"
    },
    
    # SUPPORT TREES
    {
        "plant_id": "moringa_001",
        "name": "Moringa (Drumstick)",
        "scientific_name": "Moringa oleifera",
        "local_names": {"telugu": "మునగ (Munaga)", "hindi": "सहजन (Sahjan)"},
        "canopy_diameter": 4.0,
        "recommended_spacing": 3.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "fast_growing", "edible_leaves", "windbreak"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "support_tree",
        "is_custom": False,
        "description": "Nutrient-dense leaves, pods, fast-growing nitrogen fixer"
    },
    {
        "plant_id": "neem_001",
        "name": "Neem",
        "scientific_name": "Azadirachta indica",
        "local_names": {"telugu": "వేప (Vepa)", "hindi": "नीम (Neem)"},
        "canopy_diameter": 10.0,
        "recommended_spacing": 12.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["pest_control", "shade", "medicinal", "windbreak"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "support_tree",
        "is_custom": False,
        "description": "Natural pesticide, medicinal uses, excellent shade"
    },
    {
        "plant_id": "subabul_001",
        "name": "Subabul",
        "scientific_name": "Leucaena leucocephala",
        "local_names": {"telugu": "సుబబూల్ (Subabul)", "hindi": "सुबबूल (Subabul)"},
        "canopy_diameter": 5.0,
        "recommended_spacing": 4.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "fast_growing", "fodder", "biomass"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "support_tree",
        "is_custom": False,
        "description": "Rapid biomass production, nitrogen fixing legume"
    },
    {
        "plant_id": "gliricidia_001",
        "name": "Gliricidia",
        "scientific_name": "Gliricidia sepium",
        "local_names": {"telugu": "గ్లిరిసిడియా", "hindi": "ग्लिरिसिडिया"},
        "canopy_diameter": 5.0,
        "recommended_spacing": 3.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "living_fence", "green_manure"],
        "thriving_zones": ["10a", "10b", "11a", "11b", "12a"],
        "plant_type": "support_tree",
        "is_custom": False,
        "description": "Living fence, chop-and-drop mulch producer"
    },
    {
        "plant_id": "sesbania_001",
        "name": "Sesbania",
        "scientific_name": "Sesbania grandiflora",
        "local_names": {"telugu": "అగస్తి (Agasti)", "hindi": "अगस्ती (Agasti)"},
        "canopy_diameter": 4.0,
        "recommended_spacing": 3.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "edible_flowers", "fast_growing"],
        "thriving_zones": ["10a", "10b", "11a", "11b", "12a"],
        "plant_type": "support_tree",
        "is_custom": False,
        "description": "Edible flowers, fast nitrogen fixer"
    },
    {
        "plant_id": "pongamia_001",
        "name": "Pongamia (Karanja)",
        "scientific_name": "Pongamia pinnata",
        "local_names": {"telugu": "కానుగ (Kanuga)", "hindi": "करंज (Karanj)"},
        "canopy_diameter": 8.0,
        "recommended_spacing": 10.0,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "biofuel", "shade", "soil_improver"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "support_tree",
        "is_custom": False,
        "description": "Nitrogen fixer, oil-bearing seeds, drought tolerant"
    },
    
    # SHRUBS & BUSHES
    {
        "plant_id": "curry_leaf_001",
        "name": "Curry Leaf",
        "scientific_name": "Murraya koenigii",
        "local_names": {"telugu": "కరివేపాకు (Karivepaku)", "hindi": "करी पत्ता (Kari Patta)"},
        "canopy_diameter": 2.0,
        "recommended_spacing": 2.0,
        "water_needs": "moderate",
        "sun_needs": "partial_shade",
        "function_tags": ["culinary", "medicinal", "aromatic"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b"],
        "plant_type": "shrub",
        "is_custom": False,
        "description": "Essential culinary herb, aromatic leaves"
    },
    {
        "plant_id": "hibiscus_001",
        "name": "Hibiscus",
        "scientific_name": "Hibiscus rosa-sinensis",
        "local_names": {"telugu": "మందార (Mandara)", "hindi": "गुड़हल (Gudhal)"},
        "canopy_diameter": 2.5,
        "recommended_spacing": 2.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["ornamental", "medicinal", "hedge"],
        "thriving_zones": ["9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "shrub",
        "is_custom": False,
        "description": "Beautiful flowers, medicinal properties"
    },
    {
        "plant_id": "mulberry_001",
        "name": "Mulberry",
        "scientific_name": "Morus alba",
        "local_names": {"telugu": "మల్బరీ (Mulberry)", "hindi": "शहतूत (Shahtoot)"},
        "canopy_diameter": 6.0,
        "recommended_spacing": 7.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "fodder", "shade"],
        "thriving_zones": ["8a", "8b", "9a", "9b", "10a", "10b", "11a"],
        "plant_type": "shrub",
        "is_custom": False,
        "description": "Sweet berries, excellent for silkworm rearing"
    },
    {
        "plant_id": "lemon_001",
        "name": "Lemon",
        "scientific_name": "Citrus limon",
        "local_names": {"telugu": "నిమ్మకాయ (Nimmakaya)", "hindi": "नींबू (Nimbu)"},
        "canopy_diameter": 3.0,
        "recommended_spacing": 4.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "aromatic", "culinary"],
        "thriving_zones": ["9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "shrub",
        "is_custom": False,
        "description": "Year-round citrus production"
    },
    {
        "plant_id": "tulsi_001",
        "name": "Holy Basil (Tulsi)",
        "scientific_name": "Ocimum tenuiflorum",
        "local_names": {"telugu": "తులసి (Tulasi)", "hindi": "तुलसी (Tulsi)"},
        "canopy_diameter": 0.5,
        "recommended_spacing": 0.5,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["medicinal", "aromatic", "pest_control"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b"],
        "plant_type": "shrub",
        "is_custom": False,
        "description": "Sacred plant, medicinal benefits, natural pest repellent"
    },
    
    # GROUND COVER
    {
        "plant_id": "vetiver_001",
        "name": "Vetiver",
        "scientific_name": "Chrysopogon zizanioides",
        "local_names": {"telugu": "వెటివర్ (Vetivar)", "hindi": "खस (Khas)"},
        "canopy_diameter": 1.0,
        "recommended_spacing": 0.5,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["erosion_control", "soil_stabilizer", "aromatic_root"],
        "thriving_zones": ["8b", "9a", "9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "ground_cover",
        "is_custom": False,
        "description": "Deep roots prevent erosion, aromatic oil production"
    },
    {
        "plant_id": "lemongrass_001",
        "name": "Lemongrass",
        "scientific_name": "Cymbopogon citratus",
        "local_names": {"telugu": "నిమ్మగడ్డి (Nimmagaddi)", "hindi": "नींबू घास (Nimbu Ghas)"},
        "canopy_diameter": 1.0,
        "recommended_spacing": 1.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["culinary", "medicinal", "pest_control", "aromatic"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b", "12a"],
        "plant_type": "ground_cover",
        "is_custom": False,
        "description": "Culinary herb, insect repellent, aromatic oil"
    },
    {
        "plant_id": "sweet_potato_001",
        "name": "Sweet Potato",
        "scientific_name": "Ipomoea batatas",
        "local_names": {"telugu": "చిలగడ్డ (Chilagadda)", "hindi": "शकरकंद (Shakarkand)"},
        "canopy_diameter": 2.0,
        "recommended_spacing": 1.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["food_crop", "ground_cover", "fast_growing"],
        "thriving_zones": ["8b", "9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "ground_cover",
        "is_custom": False,
        "description": "Edible tubers and leaves, excellent ground cover"
    },
    {
        "plant_id": "cowpea_001",
        "name": "Perennial Cowpea",
        "scientific_name": "Vigna unguiculata",
        "local_names": {"telugu": "అలసందలు (Alasandalu)", "hindi": "लोबिया (Lobia)"},
        "canopy_diameter": 1.5,
        "recommended_spacing": 0.5,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "food_crop", "ground_cover"],
        "thriving_zones": ["9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "ground_cover",
        "is_custom": False,
        "description": "Edible beans, nitrogen fixing legume"
    },
    {
        "plant_id": "peanut_groundcover_001",
        "name": "Perennial Peanut",
        "scientific_name": "Arachis glabrata",
        "local_names": {"telugu": "వేరుశెనగ (Verusenaga)", "hindi": "मूंगफली (Moongphali)"},
        "canopy_diameter": 1.0,
        "recommended_spacing": 0.5,
        "water_needs": "low",
        "sun_needs": "full_sun",
        "function_tags": ["nitrogen_fixer", "ground_cover", "fodder"],
        "thriving_zones": ["8b", "9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "ground_cover",
        "is_custom": False,
        "description": "Nitrogen-fixing groundcover, excellent for soil improvement"
    },
    
    # CLIMBERS
    {
        "plant_id": "passion_fruit_001",
        "name": "Passion Fruit",
        "scientific_name": "Passiflora edulis",
        "local_names": {"telugu": "పాషన్ ఫ్రూట్", "hindi": "पैशन फ्रूट"},
        "canopy_diameter": 3.0,
        "recommended_spacing": 3.0,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["fruit", "vertical_space", "fast_growing"],
        "thriving_zones": ["9b", "10a", "10b", "11a", "11b"],
        "plant_type": "climber",
        "is_custom": False,
        "description": "Vigorous climber, delicious fruit"
    },
    {
        "plant_id": "betel_leaf_001",
        "name": "Betel Leaf",
        "scientific_name": "Piper betle",
        "local_names": {"telugu": "తమలపాకు (Tamalapaku)", "hindi": "पान (Paan)"},
        "canopy_diameter": 2.0,
        "recommended_spacing": 1.5,
        "water_needs": "high",
        "sun_needs": "partial_shade",
        "function_tags": ["culinary", "medicinal", "cash_crop"],
        "thriving_zones": ["10a", "10b", "11a", "11b", "12a"],
        "plant_type": "climber",
        "is_custom": False,
        "description": "Traditional betel leaves, high-value crop"
    },
    {
        "plant_id": "pepper_vine_001",
        "name": "Black Pepper",
        "scientific_name": "Piper nigrum",
        "local_names": {"telugu": "మిర్యాలు (Miryalu)", "hindi": "काली मिर्च (Kali Mirch)"},
        "canopy_diameter": 2.0,
        "recommended_spacing": 2.0,
        "water_needs": "high",
        "sun_needs": "partial_shade",
        "function_tags": ["spice", "cash_crop", "vertical_space"],
        "thriving_zones": ["10b", "11a", "11b", "12a"],
        "plant_type": "climber",
        "is_custom": False,
        "description": "Valuable spice, grows on support trees"
    },
    {
        "plant_id": "bitter_gourd_001",
        "name": "Bitter Gourd",
        "scientific_name": "Momordica charantia",
        "local_names": {"telugu": "కాకరకాయ (Kakarakaya)", "hindi": "करेला (Karela)"},
        "canopy_diameter": 2.0,
        "recommended_spacing": 1.5,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["vegetable", "medicinal", "annual"],
        "thriving_zones": ["9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "climber",
        "is_custom": False,
        "description": "Medicinal vegetable, uses vertical space"
    },
    {
        "plant_id": "ridge_gourd_001",
        "name": "Ridge Gourd",
        "scientific_name": "Luffa acutangula",
        "local_names": {"telugu": "బీరకాయ (Beerakaya)", "hindi": "तोरई (Torai)"},
        "canopy_diameter": 2.0,
        "recommended_spacing": 1.5,
        "water_needs": "moderate",
        "sun_needs": "full_sun",
        "function_tags": ["vegetable", "fast_growing", "vertical_space"],
        "thriving_zones": ["9a", "9b", "10a", "10b", "11a", "11b"],
        "plant_type": "climber",
        "is_custom": False,
        "description": "Popular vegetable, productive climber"
    }
]

async def seed_plants():
    """Seed the database with Zone 11B plant library"""
    print("Starting plant library seeding...")
    
    # Check if plants already exist
    existing_count = await db.plants.count_documents({"is_custom": False})
    if existing_count > 0:
        print(f"Found {existing_count} existing system plants. Skipping seed.")
        return
    
    # Insert all plants
    result = await db.plants.insert_many(PLANTS_DATA)
    print(f"✅ Successfully seeded {len(result.inserted_ids)} plants to the library!")
    
    # Print summary
    plant_types = {}
    for plant in PLANTS_DATA:
        ptype = plant['plant_type']
        plant_types[ptype] = plant_types.get(ptype, 0) + 1
    
    print("\nPlant Library Summary:")
    for ptype, count in plant_types.items():
        print(f"  - {ptype.replace('_', ' ').title()}: {count} plants")
    print(f"\nTotal: {len(PLANTS_DATA)} plants added to library")

if __name__ == "__main__":
    asyncio.run(seed_plants())
    client.close()