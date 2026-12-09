import csv, io
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, text
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from app.core.database import get_db
from app.models import User
from app.models.retail import Customer, Product, Order, OrderItem
from app.routers.auth import current_user
from app.routers.retail import ProductInput, commit

router = APIRouter(prefix="/api", tags=["Bulk import"])


class Upload(BaseModel):
    csv_text: str = Field(max_length=2000000)


def parse(data, columns):
    try:
        reader = csv.DictReader(io.StringIO(data.csv_text.lstrip("\ufeff")), strict=True)
        if reader.fieldnames != columns.split(","):
            raise ValueError("Expected headers: " + columns)
        rows = list(reader)
        if not 1 <= len(rows) <= 10000:
            raise ValueError("Expected 1–10000 rows")
        if any(None in r or None in r.values() for r in rows):
            raise ValueError("Malformed row")
        return rows
    except (ValueError, csv.Error) as e:
        raise HTTPException(422, str(e))


@router.post("/products/import", status_code=201)
def products(data: Upload, user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = parse(data, "sku,name,price_minor,stock")
    seen = set()
    parsed = []
    existing = set(
        db.scalars(select(Product.sku).where(Product.organization_id == user.organization_id))
    )
    for i, r in enumerate(rows, 2):
        try:
            p = ProductInput(**r)
            if p.sku in seen or p.sku in existing:
                raise ValueError("Duplicate SKU")
            seen.add(p.sku)
            parsed.append(p)
        except ValueError:
            raise HTTPException(422, f"Row {i}: invalid product or duplicate SKU")
    db.add_all([Product(**p.model_dump(), organization_id=user.organization_id) for p in parsed])
    commit(db)
    return {"imported": len(parsed)}


@router.post("/orders/import", status_code=201)
def orders(data: Upload, user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = parse(
        data, "order_ref,customer_email,product_sku,quantity,unit_price_minor,purchased_on"
    )
    org = user.organization_id
    customers = dict(
        db.execute(select(Customer.email, Customer.id).where(Customer.organization_id == org)).all()
    )
    products = dict(
        db.execute(select(Product.sku, Product.id).where(Product.organization_id == org)).all()
    )
    groups = {}
    for i, r in enumerate(rows, 2):
        try:
            ref = r["order_ref"].strip()
            cid = customers[r["customer_email"].strip().lower()]
            pid = products[r["product_sku"]]
            qty = int(r["quantity"])
            price = int(r["unit_price_minor"])
            day = date.fromisoformat(r["purchased_on"])
            if (
                not ref
                or len(ref) > 120
                or not 1 <= qty <= 10000
                or not 0 <= price <= 100000000
                or day > date.today()
            ):
                raise ValueError()
            g = groups.setdefault(ref, (cid, day, []))
            if g[:2] != (cid, day):
                raise ValueError()
            g[2].append((pid, qty, price))
        except (ValueError, KeyError):
            raise HTTPException(422, f"Row {i}: invalid order or unknown customer/SKU")
    try:
        for ref, (cid, day, lines) in groups.items():
            o = Order(organization_id=org, customer_id=cid, purchased_on=day)
            db.add(o)
            db.flush()
            db.execute(
                text(
                    "INSERT INTO imported_order_refs (organization_id, external_ref, order_id) VALUES (:org,:ref,:oid)"
                ),
                dict(org=org, ref=ref, oid=o.id),
            )
            db.add_all(
                [
                    OrderItem(
                        organization_id=org, order_id=o.id, product_id=p, quantity=q, price_minor=v
                    )
                    for p, q, v in lines
                ]
            )
        commit(db)
    except Exception as e:
        from sqlalchemy.exc import IntegrityError

        db.rollback()
        if isinstance(e, IntegrityError):
            raise HTTPException(409, "Duplicate order reference or invalid record")
        raise
    return {"imported": len(groups), "lines": len(rows)}
