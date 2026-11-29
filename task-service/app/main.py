
from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Task
from app.auth import verify_access_token
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="TaskFlow Task Service")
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


class TaskCreate(BaseModel):
    title: str
    description: str = ""


@app.get("/health")
def health():
    return {"status": "Task Service is running"}


@app.post("/tasks")
def create_task(
    data: TaskCreate,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = Task(
        title=data.title,
        description=data.description,
        user_id=user_id
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@app.get("/tasks")
def get_tasks(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Task).filter(Task.user_id == user_id).all()


@app.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.user_id == user_id
    ).first()

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    db.delete(task)
    db.commit()
    return {"message": "Task deleted successfully"}


# UPDATE TASK STATUS: COMPLETE / PENDING

@app.patch("/tasks/{task_id}/complete")
def toggle_task_status(
    task_id: int,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    # Verify JWT token
    user_id = verify_access_token(credentials.credentials)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid token"
        )

    # Find the task belonging to the logged-in user
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.user_id == user_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    # Toggle task status
    task.is_completed = not task.is_completed

    # Save changes to PostgreSQL
    db.commit()
    db.refresh(task)

    return {
        "message": "Task status updated successfully",
        "id": task.id,
        "title": task.title,
        "is_completed": task.is_completed
    }
