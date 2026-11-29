
from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Notification
from app.auth import verify_access_token
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="TaskFlow Notification Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://taskflow.local:8080"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id = verify_access_token(credentials.credentials)

    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid token")

    return user_id


class NotificationCreate(BaseModel):
    message: str


@app.get("/health")
def health():
    return {"status": "Notification Service is running"}


@app.post("/notifications")
def create_notification(
    data: NotificationCreate,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notification = Notification(
        user_id=user_id,
        message=data.message
    )

    db.add(notification)
    db.commit()
    db.refresh(notification)

    return notification


@app.get("/notifications")
def get_notifications(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Notification).filter(
        Notification.user_id == user_id
    ).all()


@app.patch("/notifications/{notification_id}/read")
def mark_as_read(
    notification_id: int,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == user_id
    ).first()

    if notification is None:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    db.commit()

    return {"message": "Notification marked as read"}
