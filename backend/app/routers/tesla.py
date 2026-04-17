import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..auth import get_current_user
from ..services import tesla_fleet
from ..schemas import VehicleStatus, CommandResult
from ..config import settings

router = APIRouter(prefix="/api/tesla", tags=["tesla"])

_oauth_states: dict[str, int] = {}


@router.get("/authorize")
def authorize(current_user: User = Depends(get_current_user)):
    state = secrets.token_urlsafe(16)
    _oauth_states[state] = current_user.id
    url = tesla_fleet.get_oauth_url(state)
    return {"authorization_url": url}


@router.get("/callback")
async def callback(
    code: str = Query(...),
    state: str = Query(...),
    db: Session = Depends(get_db),
):
    user_id = _oauth_states.pop(state, None)
    if not user_id:
        raise HTTPException(status_code=400, detail="無効なstateパラメータです")

    try:
        tokens = await tesla_fleet.exchange_code_for_tokens(code)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Teslaトークン取得エラー: {str(e)}")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="ユーザーが見つかりません")

    user.tesla_access_token = tokens["access_token"]
    user.tesla_refresh_token = tokens.get("refresh_token")
    expires_in = tokens.get("expires_in", 3600)
    user.tesla_token_expires_at = datetime.utcnow() + timedelta(seconds=expires_in)
    db.commit()

    return RedirectResponse(url="http://localhost:5173/dashboard?tesla=connected")


@router.get("/vehicles")
async def list_tesla_vehicles(current_user: User = Depends(get_current_user)):
    if not current_user.tesla_access_token:
        raise HTTPException(status_code=400, detail="Tesla認証が必要です")
    try:
        vehicles = await tesla_fleet.get_vehicles(current_user.tesla_access_token)
        return {"vehicles": vehicles}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Tesla API エラー: {str(e)}")


@router.get("/vehicles/{vehicle_id}/status", response_model=VehicleStatus)
async def get_vehicle_status(
    vehicle_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.tesla_access_token:
        raise HTTPException(status_code=400, detail="Tesla認証が必要です")

    try:
        data = await tesla_fleet.get_vehicle_data(current_user.tesla_access_token, vehicle_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Tesla API エラー: {str(e)}")

    drive = data.get("drive_state", {})
    charge = data.get("charge_state", {})
    climate = data.get("climate_state", {})
    vehicle_state = data.get("vehicle_state", {})

    return VehicleStatus(
        vehicle_id=vehicle_id,
        state=data.get("state", "unknown"),
        locked=vehicle_state.get("locked"),
        battery_level=charge.get("battery_level"),
        battery_range=charge.get("battery_range"),
        charging_state=charge.get("charging_state"),
        latitude=drive.get("latitude"),
        longitude=drive.get("longitude"),
        odometer=vehicle_state.get("odometer"),
        inside_temp=climate.get("inside_temp"),
        outside_temp=climate.get("outside_temp"),
    )


@router.post("/vehicles/{vehicle_id}/wake", response_model=CommandResult)
async def wake_vehicle(vehicle_id: str, current_user: User = Depends(get_current_user)):
    if not current_user.tesla_access_token:
        raise HTTPException(status_code=400, detail="Tesla認証が必要です")
    try:
        result = await tesla_fleet.wake_up(current_user.tesla_access_token, vehicle_id)
        return CommandResult(success=True, message="車両をウェイクアップしました")
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/vehicles/{vehicle_id}/unlock", response_model=CommandResult)
async def unlock_vehicle(vehicle_id: str, current_user: User = Depends(get_current_user)):
    if not current_user.tesla_access_token:
        raise HTTPException(status_code=400, detail="Tesla認証が必要です")
    try:
        result = await tesla_fleet.send_command(current_user.tesla_access_token, vehicle_id, "door_unlock")
        success = result.get("result", False)
        return CommandResult(
            success=success,
            message="ドアのロックを解除しました" if success else result.get("reason", "失敗しました"),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/vehicles/{vehicle_id}/lock", response_model=CommandResult)
async def lock_vehicle(vehicle_id: str, current_user: User = Depends(get_current_user)):
    if not current_user.tesla_access_token:
        raise HTTPException(status_code=400, detail="Tesla認証が必要です")
    try:
        result = await tesla_fleet.send_command(current_user.tesla_access_token, vehicle_id, "door_lock")
        success = result.get("result", False)
        return CommandResult(
            success=success,
            message="ドアをロックしました" if success else result.get("reason", "失敗しました"),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/vehicles/{vehicle_id}/climate/start", response_model=CommandResult)
async def start_climate(vehicle_id: str, current_user: User = Depends(get_current_user)):
    if not current_user.tesla_access_token:
        raise HTTPException(status_code=400, detail="Tesla認証が必要です")
    try:
        result = await tesla_fleet.send_command(current_user.tesla_access_token, vehicle_id, "auto_conditioning_start")
        success = result.get("result", False)
        return CommandResult(success=success, message="エアコンを開始しました" if success else "失敗しました")
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
