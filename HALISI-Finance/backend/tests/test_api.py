import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

@pytest.fixture(autouse=True)
def database():
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)

@pytest.fixture
def client():
    def override_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()
    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

def test_user_project_and_funding_request_flow(client):
    user = client.post("/api/v1/users", json={"email": "amari@example.org", "full_name": "Amari K."})
    assert user.status_code == 201
    project = client.post("/api/v1/projects", json={"owner_id": user.json()["id"], "name": "Maraîchage", "description": "Culture locale", "sector": "Agriculture"})
    assert project.status_code == 201
    request = client.post("/api/v1/funding-requests", json={"applicant_id": user.json()["id"], "project_id": project.json()["id"], "amount": "1250.00", "currency": "USD", "purpose": "Acheter des semences"})
    assert request.status_code == 201
    assert request.json()["status"] == "pending"
    assert client.get("/api/v1/funding-requests").json()[0]["id"] == request.json()["id"]

def test_invalid_email_and_amount_are_rejected(client):
    assert client.post("/api/v1/users", json={"email": "invalid", "full_name": "X"}).status_code == 422
    user = client.post("/api/v1/users", json={"email": "x@example.org", "full_name": "X"}).json()
    project = client.post("/api/v1/projects", json={"owner_id": user["id"], "name": "P", "description": "D", "sector": "S"}).json()
    body = {"applicant_id": user["id"], "project_id": project["id"], "amount": 0, "purpose": "Motif"}
    assert client.post("/api/v1/funding-requests", json=body).status_code == 422

def test_conflict_and_missing_resources(client):
    payload = {"email": "x@example.org", "full_name": "X"}
    assert client.post("/api/v1/users", json=payload).status_code == 201
    assert client.post("/api/v1/users", json=payload).status_code == 409
    assert client.get("/api/v1/users/999").status_code == 404
    assert client.post("/api/v1/projects", json={"owner_id": 999, "name": "P", "description": "D", "sector": "S"}).status_code == 404

def test_project_must_belong_to_applicant(client):
    one = client.post("/api/v1/users", json={"email": "one@example.org", "full_name": "One"}).json()
    two = client.post("/api/v1/users", json={"email": "two@example.org", "full_name": "Two"}).json()
    project = client.post("/api/v1/projects", json={"owner_id": one["id"], "name": "P", "description": "D", "sector": "S"}).json()
    result = client.post("/api/v1/funding-requests", json={"applicant_id": two["id"], "project_id": project["id"], "amount": "25", "purpose": "Test"})
    assert result.status_code == 403

def test_openapi_is_available(client):
    schema = client.get("/openapi.json").json()
    assert "/api/v1/funding-requests" in schema["paths"]
