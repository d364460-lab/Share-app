from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import UserCreate, UserLogin, UserOut, Token
from ..auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=Token)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="このメールアドレスは既に登録されています")

    user = User(
        email=user_data.email,
        hashed_password=hash_password(user_data.password),
        full_name=user_data.full_name,
        phone=user_data.phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.id})
    user_out = UserOut(
        **{c.name: getattr(user, c.name) for c in user.__table__.columns},
        has_tesla_auth=bool(user.tesla_access_token),
    )
    return Token(access_token=token, token_type="bearer", user=user_out)


@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="メールアドレスまたはパスワードが正しくありません")

    token = create_access_token({"sub": user.id})
    user_out = UserOut(
        **{c.name: getattr(user, c.name) for c in user.__table__.columns},
        has_tesla_auth=bool(user.tesla_access_token),
    )
    return Token(access_token=token, token_type="bearer", user=user_out)


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return UserOut(
        **{c.name: getattr(current_user, c.name) for c in current_user.__table__.columns},
        has_tesla_auth=bool(current_user.tesla_access_token),
    )
