"""Create all tables. Run with: python -m app.db.init"""

import asyncio

from app.db.models import Base
from app.db.session import engine


async def init() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()
    print("tables created")


if __name__ == "__main__":
    asyncio.run(init())
