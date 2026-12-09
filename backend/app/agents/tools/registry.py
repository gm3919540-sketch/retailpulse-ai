from app.agents.tools.sales import build_sales_tools
from app.agents.tools.customers import build_customers_tools
from app.agents.tools.inventory import build_inventory_tools


def build_tools(db, user):
    sales_report, top_products = build_sales_tools(db, user)
    top_customers, inactive_customers, customer_segments = build_customers_tools(db, user)
    low_stock_products = build_inventory_tools(db, user)
    return [
        sales_report,
        top_customers,
        inactive_customers,
        low_stock_products,
        customer_segments,
        top_products,
    ]
