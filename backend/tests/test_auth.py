from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.main import app as fastapi_app
from app.core.database import Base, get_db
import app.models


def test_identity_and_tenant_isolation():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)

    def override():
        with factory() as db:
            yield db

    fastapi_app.dependency_overrides[get_db] = override
    try:
        with TestClient(fastapi_app) as client:
            password = "example-password-123"

            def register(email):
                response = client.post(
                    "/api/auth/register",
                    json={"email": email, "password": password, "organization_name": "Shop"},
                )
                assert response.status_code == 201, response.text
                assert "password_hash" not in response.json()
                return response.json()

            def login(email):
                response = client.post(
                    "/api/auth/login", json={"email": email, "password": password}
                )
                assert response.status_code == 200, response.text
                return {"Authorization": "Bearer " + response.json()["access_token"]}

            a = register("a@example.com")
            b = register("b@example.com")
            assert a["organization_id"] != b["organization_id"]
            headers = login("a@example.com")
            assert client.get("/api/auth/me", headers=headers).json()["id"] == a["id"]
            assert client.get("/api/auth/me").status_code == 401
            assert (
                client.post(
                    "/api/auth/login",
                    json={"email": "a@example.com", "password": "wrong-password-123"},
                ).status_code
                == 401
            )
            assert (
                client.post(
                    "/api/auth/register",
                    json={
                        "email": "a@example.com",
                        "password": password,
                        "organization_name": "Duplicate",
                    },
                ).status_code
                == 409
            )
            response = client.post(
                "/api/organization/staff",
                headers=headers,
                json={"email": "staff@example.com", "password": password},
            )
            assert response.status_code == 201, response.text
            staff = response.json()
            assert staff["organization_id"] == a["organization_id"]
            assert staff["role"] == "STAFF"
            assert (
                client.get(
                    "/api/organization/users", headers=login("staff@example.com")
                ).status_code
                == 403
            )
            users = client.get("/api/organization/users", headers=headers).json()
            assert {u["id"] for u in users} == {a["id"], staff["id"]}
    finally:
        fastapi_app.dependency_overrides.clear()
        engine.dispose()
