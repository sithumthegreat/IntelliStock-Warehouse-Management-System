
import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

# Load environment variables
load_dotenv(Path(__file__).with_name(".env"))

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL not found in .env")

try:
    with psycopg.connect(DATABASE_URL, connect_timeout=15) as conn:
        with conn.cursor() as cur:

            # Test database connection
            cur.execute("""
                SELECT current_database(), current_user, NOW();
            """)

            result = cur.fetchone()

            print("\nSuccessfully connected to Neon!")
            print("Database:", result[0])
            print("User:", result[1])
            print("Server time:", result[2])

            # List available tables
            cur.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                ORDER BY table_name;
            """)

            print("\nAvailable database tables:")

            for row in cur.fetchall():
                print("-", row[0])

except Exception as error:
    print("\nDatabase connection failed:")
    print(error)
