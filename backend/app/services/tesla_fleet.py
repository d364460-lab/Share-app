import httpx
from datetime import datetime
from typing import Optional
from ..config import settings

TESLA_AUTH_URL = "https://auth.tesla.com/oauth2/v3"
TESLA_FLEET_API = settings.tesla_audience + "/api/1"


def get_oauth_url(state: str) -> str:
    params = {
        "response_type": "code",
        "client_id": settings.tesla_client_id,
        "redirect_uri": settings.tesla_redirect_uri,
        "scope": "openid vehicle_device_data vehicle_cmds vehicle_charging_cmds",
        "state": state,
        "audience": settings.tesla_audience,
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return f"{TESLA_AUTH_URL}/authorize?{query}"


async def exchange_code_for_tokens(code: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{TESLA_AUTH_URL}/token",
            data={
                "grant_type": "authorization_code",
                "client_id": settings.tesla_client_id,
                "client_secret": settings.tesla_client_secret,
                "code": code,
                "redirect_uri": settings.tesla_redirect_uri,
                "audience": settings.tesla_audience,
            },
        )
        response.raise_for_status()
        return response.json()


async def refresh_access_token(refresh_token: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{TESLA_AUTH_URL}/token",
            data={
                "grant_type": "refresh_token",
                "client_id": settings.tesla_client_id,
                "refresh_token": refresh_token,
            },
        )
        response.raise_for_status()
        return response.json()


async def get_vehicles(access_token: str) -> list:
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{TESLA_FLEET_API}/vehicles",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        response.raise_for_status()
        data = response.json()
        return data.get("response", [])


async def get_vehicle_data(access_token: str, vehicle_id: str) -> dict:
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(
            f"{TESLA_FLEET_API}/vehicles/{vehicle_id}/vehicle_data",
            headers={"Authorization": f"Bearer {access_token}"},
            params={"endpoints": "drive_state,charge_state,climate_state,vehicle_state"},
        )
        response.raise_for_status()
        return response.json().get("response", {})


async def send_command(access_token: str, vehicle_id: str, command: str, data: Optional[dict] = None) -> dict:
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            f"{TESLA_FLEET_API}/vehicles/{vehicle_id}/command/{command}",
            headers={"Authorization": f"Bearer {access_token}"},
            json=data or {},
        )
        response.raise_for_status()
        return response.json().get("response", {})


async def wake_up(access_token: str, vehicle_id: str) -> dict:
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            f"{TESLA_FLEET_API}/vehicles/{vehicle_id}/wake_up",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        response.raise_for_status()
        return response.json().get("response", {})
