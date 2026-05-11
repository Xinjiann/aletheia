from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import ForeignKey, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Query(Base):
    __tablename__ = "queries"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    question: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(default="pending")  # pending|running|done|error
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    findings: Mapped[list["Finding"]] = relationship(back_populates="query", cascade="all, delete-orphan")
    events: Mapped[list["Event"]] = relationship(back_populates="query", cascade="all, delete-orphan")
    perspectives: Mapped[list["Perspective"]] = relationship(back_populates="query", cascade="all, delete-orphan")


class Finding(Base):
    """A single piece of evidence the agent recorded via note_finding."""

    __tablename__ = "findings"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    query_id: Mapped[UUID] = mapped_column(ForeignKey("queries.id", ondelete="CASCADE"))
    stance: Mapped[str] = mapped_column(Text)
    quote: Mapped[str] = mapped_column(Text)
    quote_translated: Mapped[str | None] = mapped_column(Text, nullable=True)
    source_url: Mapped[str] = mapped_column(Text)
    source_name: Mapped[str | None] = mapped_column(Text, nullable=True)
    language: Mapped[str] = mapped_column(default="unknown")
    region: Mapped[str | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    query: Mapped[Query] = relationship(back_populates="findings")


class Perspective(Base):
    """A clustered viewpoint produced by Phase 2 synthesis."""

    __tablename__ = "perspectives"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    query_id: Mapped[UUID] = mapped_column(ForeignKey("queries.id", ondelete="CASCADE"))
    label: Mapped[str] = mapped_column(Text)
    summary: Mapped[str] = mapped_column(Text)
    finding_ids: Mapped[list] = mapped_column(JSONB, default=list)
    languages: Mapped[list] = mapped_column(JSONB, default=list)
    regions: Mapped[list] = mapped_column(JSONB, default=list)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    query: Mapped[Query] = relationship(back_populates="perspectives")


class Event(Base):
    """Streamed agent loop event — replayable for late subscribers."""

    __tablename__ = "events"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    query_id: Mapped[UUID] = mapped_column(ForeignKey("queries.id", ondelete="CASCADE"))
    seq: Mapped[int]
    type: Mapped[str]
    payload: Mapped[dict] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    query: Mapped[Query] = relationship(back_populates="events")
