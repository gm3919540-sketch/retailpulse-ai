from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.main import app as api
from app.core.database import Base, get_db


def test_retail():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)

    def override():
        with factory() as db:
            yield db

    api.dependency_overrides[get_db] = override
    try:
        with TestClient(api) as c:

            def login(email):
                data = {"email": email, "password": "example-password-123"}
                assert (
                    c.post(
                        "/api/auth/register", json={**data, "organization_name": "Shop"}
                    ).status_code
                    == 201
                )
                return {
                    "Authorization": "Bearer "
                    + c.post("/api/auth/login", json=data).json()["access_token"]
                }

            a = login("a@example.com")
            b = login("b@example.com")

            def post(path, data):
                r = c.post("/api/" + path, json=data, headers=a)
                assert r.status_code == 201, r.text
                return r.json()

            customer = post("customers", {"name": "Buyer", "email": "buyer@example.com"})
            product = post(
                "products", {"name": "Tea", "sku": "T1", "price_minor": 10000, "stock": 5}
            )
            order = {
                "customer_id": customer["id"],
                "items": [{"product_id": product["id"], "quantity": 2}],
            }
            assert post("orders", order)["total_minor"] == 20000
            assert c.get("/api/products", headers=a).json()[0]["stock"] == 3
            assert (
                c.post(
                    "/api/orders",
                    json={**order, "items": [{"product_id": product["id"], "quantity": 4}]},
                    headers=a,
                ).status_code
                == 409
            )
            assert c.get("/api/products", headers=a).json()[0]["stock"] == 3
            assert c.get("/api/customers", headers=b).json() == []
            assert (
                c.patch(
                    "/api/customers/" + customer["id"] + "/consent",
                    json={"email_consent": True},
                    headers=b,
                ).status_code
                == 404
            )
            assert c.get("/api/segments", headers=a).json()[0]["monetary_minor"] == 20000
            assert c.get("/api/segments", headers=b).json() == []
    finally:
        api.dependency_overrides.clear()
        engine.dispose()
