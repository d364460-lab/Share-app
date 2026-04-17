from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from ..database import get_db
from ..models import Booking, Vehicle, BookingStatus, User
from ..schemas import BookingCreate, BookingOut
from ..auth import get_current_user

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


def calculate_cost(vehicle: Vehicle, start_time: datetime, end_time: datetime) -> float:
    hours = (end_time - start_time).total_seconds() / 3600
    if vehicle.hourly_rate and hours < 24:
        return round(hours * vehicle.hourly_rate, 2)
    days = hours / 24
    return round(days * vehicle.daily_rate, 2)


@router.post("", response_model=BookingOut)
def create_booking(
    booking_data: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if booking_data.start_time >= booking_data.end_time:
        raise HTTPException(status_code=400, detail="終了時間は開始時間より後にしてください")
    if booking_data.start_time < datetime.utcnow():
        raise HTTPException(status_code=400, detail="過去の時間は予約できません")

    vehicle = db.query(Vehicle).filter(Vehicle.id == booking_data.vehicle_id, Vehicle.is_available == True).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="車両が見つからないか利用不可です")

    conflict = (
        db.query(Booking)
        .filter(
            Booking.vehicle_id == booking_data.vehicle_id,
            Booking.status.in_([BookingStatus.pending, BookingStatus.active]),
            Booking.start_time < booking_data.end_time,
            Booking.end_time > booking_data.start_time,
        )
        .first()
    )
    if conflict:
        raise HTTPException(status_code=409, detail="この期間はすでに予約されています")

    cost = calculate_cost(vehicle, booking_data.start_time, booking_data.end_time)

    booking = Booking(
        user_id=current_user.id,
        vehicle_id=booking_data.vehicle_id,
        start_time=booking_data.start_time,
        end_time=booking_data.end_time,
        status=BookingStatus.pending,
        total_cost=cost,
        notes=booking_data.notes,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.get("", response_model=List[BookingOut])
def list_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.created_at.desc())
        .all()
    )


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="予約が見つかりません")
    return booking


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="予約が見つかりません")
    if booking.status not in [BookingStatus.pending, BookingStatus.active]:
        raise HTTPException(status_code=400, detail="この予約はキャンセルできません")

    booking.status = BookingStatus.cancelled
    db.commit()
    db.refresh(booking)
    return booking


@router.post("/{booking_id}/start", response_model=BookingOut)
def start_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id,
        Booking.status == BookingStatus.pending,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="予約が見つかりません")

    booking.status = BookingStatus.active
    db.commit()
    db.refresh(booking)
    return booking


@router.post("/{booking_id}/complete", response_model=BookingOut)
def complete_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id,
        Booking.status == BookingStatus.active,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="予約が見つかりません")

    booking.status = BookingStatus.completed
    booking.actual_end_time = datetime.utcnow()
    db.commit()
    db.refresh(booking)
    return booking
