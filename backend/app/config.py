from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    tesla_client_id: str = ""
    tesla_client_secret: str = ""
    tesla_redirect_uri: str = "http://localhost:8000/api/tesla/callback"
    tesla_audience: str = "https://fleet-api.prd.na.vn.cloud.tesla.com"

    database_url: str = "sqlite:///./sharecar.db"

    class Config:
        env_file = ".env"


settings = Settings()
