import os
from typing import Optional
from dotenv import load_dotenv
from supabase import create_client, Client

# Load environment variables from .env file
load_dotenv()

SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "").strip()
# Treat values copied from .env.example as unconfigured. This keeps local demo
# mode usable before real Supabase project credentials have been added.
SUPABASE_CONFIGURED = bool(
    SUPABASE_URL.startswith("https://")
    and ".supabase.co" in SUPABASE_URL
    and "your-project-id" not in SUPABASE_URL
    and SUPABASE_KEY
    and "your_copied" not in SUPABASE_KEY
)

if not SUPABASE_CONFIGURED:
    print("\n" + "=" * 60)
    print("WARNING: MISSING SUPABASE CREDENTIALS in backend/.env")
    print("Please set SUPABASE_URL and SUPABASE_KEY to connect to your database.")
    print("=" * 60 + "\n")

# Only create a client once valid credentials are supplied. The application also
# supports a local demo datastore, so a placeholder client is neither needed nor
# accepted by recent versions of the Supabase SDK.
supabase: Optional[Client] = (
    create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_CONFIGURED else None
)

