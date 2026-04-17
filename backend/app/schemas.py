from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional
from .models import BookingStatus


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str]
    is_admin: bool
    has_tesla_auth: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class VehicleCreate(BaseModel):
    tesla_vehicle_id: str
    vin: Optional[str] = None
    display_name: str
    model: Optional[str] = None
    color: Optional[str] = None
    daily_rate: float
    hourly_rate: Optional[float] = None
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    thumbnail_url: Optional[str] = None


class VehicleOut(BaseModel):
    id: int
    tesla_vehicle_id: str
    vin: Optional[str]
    display_name: str
    model: Optional[str]
    color: Optional[str]
    daily_rate: float
    hourly_rate: Optional[float]
    location_name: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    is_available: bool
    thumbnail_url: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class VehicleStatus(BaseModel):
    vehicle_id: str
    state: str
    locked: Optional[bool]
    battery_level: Optional[int]
    battery_range: Optional[float]
    charging_state: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    odometer: Optional[float]
    inside_temp: Optional[float]
    outside_temp: Optional[float]


class BookingCreate(BaseModel):
    vehicle_id: int
    start_time: datetime
    end_time: datetime
    notes: Optional[str] = None


class BookingOut(BaseModel):
    id: int
    user_id: int
    vehicle_id: int
    start_time: datetime
    end_time: datetime
    actual_end_time: Optional[datetime]
    status: BookingStatus
    total_cost: Optional[float]
    notes: Optional[str]
    created_at: datetime
    vehicle: VehicleOut

    class Config:
        from_attributes = True


class CommandResult(BaseModel):
    success: bool
    message: str
