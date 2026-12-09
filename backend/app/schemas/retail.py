from datetime import date
from pydantic import BaseModel, EmailStr, Field


class CustomerInput(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=32)


class Consent(BaseModel):
    email_consent: bool = False
    sms_consent: bool = False
    whatsapp_consent: bool = False


class ProductInput(BaseModel):
    sku: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=120)
    price_minor: int = Field(ge=0, le=100000000)
    stock: int = Field(ge=0, le=1000000)


class Stock(BaseModel):
    stock: int = Field(ge=0, le=1000000)


class Line(BaseModel):
    product_id: str
    quantity: int = Field(gt=0, le=10000)


class OrderInput(BaseModel):
    customer_id: str
    items: list[Line] = Field(min_length=1, max_length=100)
    purchased_on: date = Field(default_factory=date.today)


class CSVInput(BaseModel):
    csv_text: str = Field(max_length=200000)
