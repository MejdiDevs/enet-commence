import os
from dotenv import load_dotenv
from supabase import create_client, Client

# Load environment variables
load_dotenv(dotenv_path="../.env")
SUPABASE_URL = os.getenv("VITE_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Error: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env")
    exit(1)

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# ==========================================
# STATIC DATA DEFINITIONS
# Edit these lists with the real ENET'Com data!
# ==========================================

PROGRAMS = [
    {
        "name": "Software Engineering (Génie Logiciel)",
        "slug": "software-engineering",
        "short_description": "A comprehensive track focusing on modern software architecture, web technologies, and AI.",
        "department": "Computer Science",
        "degree_type": "Ingénieur",
        "duration_years": 3
    },
    {
        "name": "Telecommunications",
        "slug": "telecom",
        "short_description": "Focuses on network infrastructures, signal processing, and wireless communications.",
        "department": "Telecommunications",
        "degree_type": "Ingénieur",
        "duration_years": 3
    }
]

# We will populate this with the UUIDs returned from Supabase after inserting the programs
PROGRAM_IDS = {}

def seed_programs():
    print("Seeding programs...")
    for prog in PROGRAMS:
        try:
            # Upsert based on slug
            res = supabase.table("programs").upsert(prog, on_conflict="slug").execute()
            if res.data:
                prog_id = res.data[0]['id']
                PROGRAM_IDS[prog['slug']] = prog_id
                print(f"  Inserted: {prog['name']} ({prog_id})")
        except Exception as e:
            print(f"  Failed to insert {prog['name']}: {e}")

def seed_program_details():
    print("\nSeeding program details...")
    details = [
        {
            "program_id": PROGRAM_IDS.get("software-engineering"),
            "curriculum": {"year1": ["Algo", "Maths"], "year2": ["Web", "DB"], "year3": ["AI", "PFE"]},
            "career_outcomes": ["Software Architect", "Full Stack Developer", "Data Engineer"],
            "prerequisites": "Prepa Math/Physics or Computer Science degree",
            "tuition_info": "Public University Fees"
        }
    ]
    for det in details:
        if not det["program_id"]: continue
        try:
            # We don't have a unique constraint on program_id in details, so we just insert. 
            # In a real scenario, you might want to clear old details first.
            supabase.table("program_details").delete().eq("program_id", det["program_id"]).execute()
            supabase.table("program_details").insert(det).execute()
            print(f"  Inserted details for program_id: {det['program_id']}")
        except Exception as e:
            print(f"  Failed to insert details: {e}")

def seed_admission_stats():
    print("\nSeeding admission stats...")
    stats = [
        {
            "program_id": PROGRAM_IDS.get("software-engineering"),
            "year": 2024,
            "track": "MP (Math-Physique)",
            "min_score": 14.5,
            "max_rank": 450,
            "source": "Official 2024 Orientation Guide"
        },
        {
            "program_id": PROGRAM_IDS.get("telecom"),
            "year": 2024,
            "track": "MP (Math-Physique)",
            "min_score": 13.0,
            "max_rank": 800,
            "source": "Official 2024 Orientation Guide"
        }
    ]
    for stat in stats:
        if not stat["program_id"]: continue
        try:
            supabase.table("admission_stats").delete().eq("program_id", stat["program_id"]).eq("year", stat["year"]).execute()
            supabase.table("admission_stats").insert(stat).execute()
            print(f"  Inserted stats for {stat['track']} ({stat['year']})")
        except Exception as e:
            print(f"  Failed to insert stats: {e}")

def seed_ieee():
    print("\nSeeding IEEE activities...")
    ieee = [
        {
            "program_id": PROGRAM_IDS.get("software-engineering"),
            "title": "IEEE Computer Society Chapter",
            "description": "The CS chapter focuses on coding competitions (Xtreme), AI workshops, and software development bootcamps.",
            "benefit_summary": "Gain hands-on coding experience and international networking opportunities.",
            "category": "Chapter"
        }
    ]
    for act in ieee:
        if not act["program_id"]: continue
        try:
            supabase.table("ieee_activities").delete().eq("title", act["title"]).execute()
            supabase.table("ieee_activities").insert(act).execute()
            print(f"  Inserted IEEE Activity: {act['title']}")
        except Exception as e:
            print(f"  Failed to insert IEEE: {e}")

if __name__ == "__main__":
    print("--- Starting Static Data Seed ---")
    seed_programs()
    seed_program_details()
    seed_admission_stats()
    seed_ieee()
    print("--- Seeding Complete ---")
