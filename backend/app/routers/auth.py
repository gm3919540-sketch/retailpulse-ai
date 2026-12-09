import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_password, verify_password, issue_token, decode_token
from app.models import Organization, User
from app.schemas.auth import Credentials, Register, UserView, Token

router = APIRouter(prefix="/api", tags=["Authentication"])
bearer = HTTPBearer(auto_error=False)


def unauthorized():
    return HTTPException(
        401, "Invalid credentials or token", headers={"WWW-Authenticate": "Bearer"}
    )


def current_user(
    auth: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)
):
    if auth is None:
        raise unauthorized()
    try:
        user = db.get(User, decode_token(auth.credentials))
    except jwt.InvalidTokenError:
        raise unauthorized()
    if user is None:
        raise unauthorized()
    return user


def admin(user: User = Depends(current_user)):
    if user.role != "ADMIN":
        raise HTTPException(403, "Admin required")
    return user


def save(db):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email already registered")


@router.post("/auth/register", response_model=UserView, status_code=201)
def register(data: Register, db: Session = Depends(get_db)):
    org = Organization(name=data.organization_name.strip())
    if not org.name:
        raise HTTPException(422, "Organization name required")
    db.add(org)
    db.flush()
    user = User(
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        organization_id=org.id,
        role="ADMIN",
    )
    db.add(user)
    save(db)
    return user


@router.post("/auth/login", response_model=Token)
def login(data: Credentials, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user is None or not verify_password(data.password, user.password_hash):
        raise unauthorized()
    return Token(access_token=issue_token(user.id))


@router.get("/auth/me", response_model=UserView)
def me(user: User = Depends(current_user)):
    return user


@router.post("/organization/staff", response_model=UserView, status_code=201)
def create_staff(data: Credentials, user: User = Depends(admin), db: Session = Depends(get_db)):
    staff = User(
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        organization_id=user.organization_id,
        role="STAFF",
    )
    db.add(staff)
    save(db)
    return staff


@router.get("/organization/users", response_model=list[UserView])
def list_users(user: User = Depends(admin), db: Session = Depends(get_db)):
    return db.scalars(
        select(User).where(User.organization_id == user.organization_id).order_by(User.email)
    ).all()
