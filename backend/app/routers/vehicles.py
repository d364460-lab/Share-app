from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import Vehicle, Booking, BookingStatus
from ..schemas import VehicleCreate, VehicleOut
from ..auth import get_current_user, get_admin_user
from ..models import User
from datetime import datetime

router = APIRouter(prefix="/api/vehicles", tags=["vehicles"])


@router.get("", response_model=List[VehicleOut])
def list_vehicles(db: Session = Depends(get_db)):
    return db.query(Vehicle).all()


@router.get("/available", response_model=List[VehicleOut])
def list_available_vehicles(
    start_time: datetime = None,
    end_time: datetime = None,
    db: Session = Depends(get_db),
):
    query = db.query(Vehicle).filter(Vehicle.is_available == True)

    if start_time and end_time:
        booked_ids = (
            db.query(Booking.vehicle_id)
            .filter(
                Booking.status.in_([BookingStatus.pending, BookingStatus.active]),
                Booking.start_time < end_time,
                Booking.end_time > start_time,
            )
            .subquery()
        )
        query = query.filter(~Vehicle.id.in_(booked_ids))

    return query.all()


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="車両が見つかりません")
    return vehicle


@router.post("", response_model=VehicleOut)
def create_vehicle(
    vehicle_data: VehicleCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    if db.query(Vehicle).filter(Vehicle.tesla_vehicle_id == vehicle_data.tesla_vehicle_id).first():
        raise HTTPException(status_code=400, detail="この車両IDは既に登録されています")

    vehicle = Vehicle(**vehicle_data.model_dump())
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.put("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: int,
    vehicle_data: VehicleCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="車両が見つかりません")

    for key, value in vehicle_data.model_dump().items():
        setattr(vehicle, key, value)
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.delete("/{vehicle_id}")
def delete_vehicle(
    vehicle_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="車両が見つかりません")
    db.delete(vehicle)
    db.commit()
    return {"message": "車両を削除しました"}
