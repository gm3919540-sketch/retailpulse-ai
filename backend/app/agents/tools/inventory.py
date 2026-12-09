from sqlalchemy import select
from app.models.retail import Product
from langchain_core.tools import tool


def build_inventory_tools(db, user):
    org = user.organization_id

    @tool
    def get_low_stock_products(threshold: int = 10) -> list:
        """Return up to 20 products at or below a stock threshold."""
        if not 0 <= threshold <= 1000000:
            raise ValueError("Invalid threshold")
        return [
            {"sku": p.sku, "name": p.name, "stock": p.stock}
            for p in db.scalars(
                select(Product)
                .where(Product.organization_id == org, Product.stock <= threshold)
                .order_by(Product.stock, Product.id)
                .limit(20)
            )
        ]

    return get_low_stock_products
