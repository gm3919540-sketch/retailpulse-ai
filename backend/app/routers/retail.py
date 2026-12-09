import csv, io
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import User
from app.models.retail import Customer, Product, Order, OrderItem
from app.routers.auth import current_user

from app.repositories.segments import calculate_segments
from app.repositories.common import scoped, view, commit
from app.schemas.retail import (
    CustomerInput,
    Consent,
    ProductInput,
    Stock,
    Line,
    OrderInput,
    CSVInput,
)

router = APIRouter(prefix="/api", tags=["Retail"])


@router.post("/customers", status_code=201)
def create_customer(
    data: CustomerInput, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    obj = Customer(
        **data.model_dump(exclude={"email"}),
        email=data.email.lower(),
        organization_id=user.organization_id
    )
    db.add(obj)
    commit(db)
    return view(obj)


@router.get("/customers")
def customers(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        view(x)
        for x in db.scalars(
            select(Customer)
            .where(Customer.organization_id == user.organization_id)
            .order_by(Customer.id)
            .limit(1000)
        )
    ]


@router.post("/customers/import", status_code=201)
def import_customers(
    data: CSVInput, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    try:
        rows = list(csv.DictReader(io.StringIO(data.csv_text)))
        if not rows or len(rows) > 1000:
            raise ValueError("Expected 1–1000 rows")
        parsed = [
            CustomerInput(name=r["name"], email=r["email"], phone=r.get("phone") or None)
            for r in rows
        ]
    except (ValueError, KeyError, csv.Error):
        raise HTTPException(422, "Invalid CSV: name,email,phone expected")
    for p in parsed:
        db.add(
            Customer(
                **p.model_dump(exclude={"email"}),
                email=p.email.lower(),
                organization_id=user.organization_id
            )
        )
    commit(db)
    return {"imported": len(parsed)}


@router.patch("/customers/{ident}/consent")
def consent(
    ident: str, data: Consent, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    obj = scoped(db, Customer, user, ident)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    commit(db)
    return view(obj)


@router.post("/products", status_code=201)
def create_product(
    data: ProductInput, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    obj = Product(**data.model_dump(), organization_id=user.organization_id)
    db.add(obj)
    commit(db)
    return view(obj)


@router.get("/products")
def products(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        view(x)
        for x in db.scalars(
            select(Product)
            .where(Product.organization_id == user.organization_id)
            .order_by(Product.id)
            .limit(1000)
        )
    ]


@router.patch("/products/{ident}/stock")
def stock(
    ident: str, data: Stock, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    obj = scoped(db, Product, user, ident)
    obj.stock = data.stock
    commit(db)
    return view(obj)


@router.post("/orders", status_code=201)
def create_order(
    data: OrderInput, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    scoped(db, Customer, user, data.customer_id)
    if data.purchased_on > date.today():
        raise HTTPException(422, "Future purchase date")
    quantities = {}
    for line in data.items:
        quantities[line.product_id] = quantities.get(line.product_id, 0) + line.quantity
    obj = Order(
        organization_id=user.organization_id,
        customer_id=data.customer_id,
        purchased_on=data.purchased_on,
    )
    db.add(obj)
    db.flush()
    total = 0
    for ident, qty in sorted(quantities.items()):
        price = db.execute(
            update(Product)
            .where(
                Product.id == ident,
                Product.organization_id == user.organization_id,
                Product.stock >= qty,
            )
            .values(stock=Product.stock - qty)
            .returning(Product.price_minor)
        ).scalar_one_or_none()
        if price is None:
            db.rollback()
            raise HTTPException(409, "Product unavailable or insufficient stock")
        db.add(
            OrderItem(
                organization_id=user.organization_id,
                order_id=obj.id,
                product_id=ident,
                quantity=qty,
                price_minor=price,
            )
        )
        total += qty * price
    commit(db)
    return {**view(obj), "total_minor": total}


@router.get("/orders")
def orders(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [
        view(x)
        for x in db.scalars(
            select(Order)
            .where(Order.organization_id == user.organization_id)
            .order_by(Order.purchased_on.desc())
            .limit(1000)
        )
    ]


@router.get("/segments")
def segments(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return calculate_segments(user, db)
