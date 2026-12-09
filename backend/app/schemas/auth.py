from pydantic import BaseModel, EmailStr, Field, ConfigDict


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class Register(Credentials):
    organization_name: str = Field(min_length=1, max_length=120)


class UserView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: EmailStr
    organization_id: str
    role: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
