from datetime import date, timedelta
from sqlalchemy import select, func, and_
from app.models.retail import Product, Order, OrderItem
from app.agents.tools.validation import bounded
from langchain_core.tools import tool


def build_sales_tools(db, user):
    org = user.organization_id
    revenue = OrderItem.quantity * OrderItem.price_minor
    join_order = and_(
        OrderItem.order_id == Order.id, OrderItem.organization_id == Order.organization_id
    )

    @tool
    def get_sales_report(days: int = 30) -> dict:
        """Get recorded sales revenue in minor currency units and order count over recent calendar days."""
        start = date.today() - timedelta(days=bounded(days, 365) - 1)
        count, total = db.execute(
            select(func.count(func.distinct(Order.id)), func.coalesce(func.sum(revenue), 0))
            .select_from(Order)
            .join(OrderItem, join_order)
            .where(Order.organization_id == org, Order.purchased_on.between(start, date.today()))
        ).one()
        return {"days": days, "orders": count, "revenue_minor": int(total)}

    @tool
    def get_top_products(days: int = 30, limit: int = 5) -> list:
        """Rank products by units sold during recent calendar days."""
        start = date.today() - timedelta(days=bounded(days, 365) - 1)
        units = func.sum(OrderItem.quantity)
        stmt = (
            select(Product.sku, Product.name, units, func.sum(revenue))
            .select_from(Order)
            .join(OrderItem, join_order)
            .join(
                Product,
                and_(
                    Product.id == OrderItem.product_id,
                    Product.organization_id == OrderItem.organization_id,
                ),
            )
            .where(Order.organization_id == org, Order.purchased_on.between(start, date.today()))
            .group_by(Product.id, Product.sku, Product.name)
            .order_by(units.desc(), Product.id)
            .limit(bounded(limit, 20))
        )
        return [
            {"sku": sku, "name": name, "units": int(q), "revenue_minor": int(v)}
            for sku, name, q, v in db.execute(stmt)
        ]

    return get_sales_report, get_top_products
