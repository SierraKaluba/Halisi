from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import FundingRequest, Project, User
from app.schemas import FundingRequestCreate, FundingRequestRead, FundingRequestStatusUpdate, ProjectCreate, ProjectRead, UserCreate, UserRead

settings = get_settings()
app = FastAPI(title=settings.app_name, version="1.0.0", description="API de gestion des utilisateurs, projets et demandes de financement.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=bool(settings.allowed_origins),
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health", tags=["system"], summary="Vérifier la disponibilité")
def health():
    return {"status": "ok"}


@app.post(f"{settings.api_prefix}/users", response_model=UserRead, status_code=status.HTTP_201_CREATED, tags=["users"], responses={409: {"description": "Adresse déjà utilisée"}})
def create_user(payload: UserCreate, db: Session = Depends(get_db)):
    user = User(**payload.model_dump())
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Un utilisateur avec cette adresse existe déjà.")
    return user


@app.get(f"{settings.api_prefix}/users", response_model=list[UserRead], tags=["users"])
def list_users(limit: int = Query(default=50, ge=1, le=100), offset: int = Query(default=0, ge=0), db: Session = Depends(get_db)):
    return db.scalars(select(User).order_by(User.id).limit(limit).offset(offset)).all()


@app.get(f"{settings.api_prefix}/users/{{user_id}}", response_model=UserRead, tags=["users"], responses={404: {"description": "Utilisateur introuvable"}})
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")
    return user


@app.delete(f"{settings.api_prefix}/users/{{user_id}}", status_code=status.HTTP_204_NO_CONTENT, tags=["users"], responses={404: {"description": "Utilisateur introuvable"}})
def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")
    db.delete(user)
    db.commit()


@app.post(f"{settings.api_prefix}/projects", response_model=ProjectRead, status_code=status.HTTP_201_CREATED, tags=["projects"], responses={404: {"description": "Propriétaire introuvable"}})
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    if db.get(User, payload.owner_id) is None:
        raise HTTPException(status_code=404, detail="Propriétaire introuvable.")
    project = Project(**payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@app.get(f"{settings.api_prefix}/projects", response_model=list[ProjectRead], tags=["projects"])
def list_projects(owner_id: int | None = Query(default=None, gt=0), limit: int = Query(default=50, ge=1, le=100), offset: int = Query(default=0, ge=0), db: Session = Depends(get_db)):
    query = select(Project).order_by(Project.id)
    if owner_id is not None:
        query = query.where(Project.owner_id == owner_id)
    return db.scalars(query.limit(limit).offset(offset)).all()


@app.get(f"{settings.api_prefix}/projects/{{project_id}}", response_model=ProjectRead, tags=["projects"], responses={404: {"description": "Projet introuvable"}})
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    return project


@app.delete(f"{settings.api_prefix}/projects/{{project_id}}", status_code=status.HTTP_204_NO_CONTENT, tags=["projects"], responses={404: {"description": "Projet introuvable"}})
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    db.delete(project)
    db.commit()


@app.post(f"{settings.api_prefix}/funding-requests", response_model=FundingRequestRead, status_code=status.HTTP_201_CREATED, tags=["funding requests"], responses={404: {"description": "Demandeur ou projet introuvable"}, 403: {"description": "Le projet doit appartenir au demandeur"}})
def create_funding_request(payload: FundingRequestCreate, db: Session = Depends(get_db)):
    if db.get(User, payload.applicant_id) is None:
        raise HTTPException(status_code=404, detail="Demandeur introuvable.")
    project = db.get(Project, payload.project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    if project.owner_id != payload.applicant_id:
        raise HTTPException(status_code=403, detail="Le projet doit appartenir au demandeur.")
    request = FundingRequest(**payload.model_dump())
    db.add(request)
    db.commit()
    db.refresh(request)
    return request


@app.get(f"{settings.api_prefix}/funding-requests", response_model=list[FundingRequestRead], tags=["funding requests"])
def list_funding_requests(applicant_id: int | None = Query(default=None, gt=0), limit: int = Query(default=50, ge=1, le=100), offset: int = Query(default=0, ge=0), db: Session = Depends(get_db)):
    query = select(FundingRequest).order_by(FundingRequest.id)
    if applicant_id is not None:
        query = query.where(FundingRequest.applicant_id == applicant_id)
    return db.scalars(query.limit(limit).offset(offset)).all()


@app.get(f"{settings.api_prefix}/funding-requests/{{request_id}}", response_model=FundingRequestRead, tags=["funding requests"], responses={404: {"description": "Demande introuvable"}})
def get_funding_request(request_id: int, db: Session = Depends(get_db)):
    request = db.get(FundingRequest, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="Demande introuvable.")
    return request


@app.patch(f"{settings.api_prefix}/funding-requests/{{request_id}}/status", response_model=FundingRequestRead, tags=["funding requests"], responses={404: {"description": "Demande introuvable"}})
def update_funding_request_status(request_id: int, payload: FundingRequestStatusUpdate, db: Session = Depends(get_db)):
    request = db.get(FundingRequest, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="Demande introuvable.")
    request.status = payload.status
    db.commit()
    db.refresh(request)
    return request


@app.delete(f"{settings.api_prefix}/funding-requests/{{request_id}}", status_code=status.HTTP_204_NO_CONTENT, tags=["funding requests"], responses={404: {"description": "Demande introuvable"}})
def delete_funding_request(request_id: int, db: Session = Depends(get_db)):
    request = db.get(FundingRequest, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="Demande introuvable.")
    db.delete(request)
    db.commit()
