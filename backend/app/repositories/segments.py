from datetime import date
from sqlalchemy import select, func
from app.models.retail import Customer, Order, OrderItem


def calculate_segments(user, db):
    totals = (
        select(
            Order.customer_id.label("cid"),
            func.max(Order.purchased_on).label("last"),
            func.count(func.distinct(Order.id)).label("frequency"),
            func.sum(OrderItem.quantity * OrderItem.price_minor).label("money"),
        )
        .join(
            OrderItem,
            (OrderItem.order_id == Order.id) & (OrderItem.organization_id == Order.organization_id),
        )
        .where(Order.organization_id == user.organization_id)
        .group_by(Order.customer_id)
        .subquery()
    )
    rows = db.execute(
        select(Customer.id, Customer.name, totals.c.last, totals.c.frequency, totals.c.money)
        .outerjoin(totals, totals.c.cid == Customer.id)
        .where(Customer.organization_id == user.organization_id)
    )
    result = []
    for ident, name, last, f, m in rows:
        r = (date.today() - last).days if last else None
        f = f or 0
        m = m or 0
        label = (
            "No purchases"
            if r is None
            else (
                "Lost"
                if r > 180
                else (
                    "At Risk"
                    if r > 90
                    else (
                        "Champion"
                        if r <= 30 and f >= 5 and m >= 1000000
                        else "Loyal" if f >= 3 else "New" if f == 1 and r <= 30 else "Regular"
                    )
                )
            )
        )
        result.append(
            dict(
                customer_id=ident,
                name=name,
                recency_days=r,
                frequency=f,
                monetary_minor=m,
                segment=label,
            )
        )
    return result
