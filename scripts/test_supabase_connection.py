"""
Utility script to test live connection to Supabase PostgreSQL database
"""
import os
import sys
from sqlalchemy import create_engine, text

def test_connection():
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("[!] ERROR: DATABASE_URL environment variable is not set.")
        print("    Example: export DATABASE_URL='postgresql://postgres.[ref]:[pass]@aws-0-[region].pooler.supabase.com:6543/postgres'")
        sys.exit(1)

    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql://", 1)

    print(f"[*] Testing connection to Supabase...")
    try:
        engine = create_engine(db_url, pool_pre_ping=True)
        with engine.connect() as conn:
            result = conn.execute(text("SELECT version();")).fetchone()
            print(f"[+] SUCCESS! Connected to Supabase PostgreSQL:")
            print(f"    {result[0]}")
            
            # Check tables
            tables = conn.execute(text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public';
            """)).fetchall()
            print(f"[+] Public tables found: {[t[0] for t in tables]}")
    except Exception as e:
        print(f"[!] FAILED to connect: {e}")
        sys.exit(1)

if __name__ == "__main__":
    test_connection()
