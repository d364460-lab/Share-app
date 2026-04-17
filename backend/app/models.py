from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from .database import Base


class BookingStatus(str, enum.Enum):
    pending = "pending"
    active = "active"
    completed = "completed"
    cancelled = "cancelled"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String)
    is_admin = Column(Boolean, default=False)
    tesla_access_token = Column(Text)
    tesla_refresh_token = Column(Text)
    tesla_token_expires_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.now())

    bookings = relationship("Booking", back_populates="user")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    tesla_vehicle_id = Column(String, unique=True, index=True, nullable=False)
    vin = Column(String, unique=True)
    display_name = Column(String, nullable=False)
    model = Column(String)
    color = Column(String)
    daily_rate = Column(Float, nullable=False)
    hourly_rate = Column(Float)
    location_name = Column(String)
    latitude = Column(Float)
    longitude = Column(Float)
    is_available = Column(Boolean, default=True)
    thumbnail_url = Column(String)
    created_at = Column(DateTime, server_default=func.now())

    bookings = relationship("Booking", back_populates="vehicle")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    actual_end_time = Column(DateTime)
    status = Column(Enum(BookingStatus), default=BookingStatus.pending)
    total_cost = Column(Float)
    notes = Column(Text)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="bookings")
    vehicle = relationship("Vehicle", back_populates="bookings")
