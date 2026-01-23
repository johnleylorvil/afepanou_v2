from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI(title="E-LOGISTIK API")
api_router = APIRouter(prefix="/api")

# Mount static files for product images
app.mount("/uploads", StaticFiles(directory="/app/backend/uploads"), name="uploads")

# ==================== MODELS ====================

# User Models
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str  # "manager" or "livreur"
    site_id: Optional[str] = None

class UserCreate(UserBase):
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Site Models
class SiteBase(BaseModel):
    name: str
    address: str
    phone: Optional[str] = None
    description: Optional[str] = None

class SiteCreate(SiteBase):
    pass

class Site(SiteBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Supplier Models
class SupplierBase(BaseModel):
    name: str
    contact_person: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None

class SupplierCreate(SupplierBase):
    pass

class Supplier(SupplierBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Product Models
class ProductSupplierInfo(BaseModel):
    supplier_id: str
    purchase_price: float
    lead_time_days: Optional[int] = None
    min_quantity: Optional[int] = None

class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    sale_price: float
    low_stock_threshold: int = 10
    site_id: str
    category_id: Optional[str] = None
    image_url: Optional[str] = None
    visible_on_shop: bool = True

class ProductCreate(ProductBase):
    initial_quantity: int = 0
    suppliers: Optional[List[ProductSupplierInfo]] = []

class Product(ProductBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    quantity: int = 0
    suppliers: List[ProductSupplierInfo] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Client Models
class ClientBase(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: str
    address: str
    site_id: str

class ClientCreate(ClientBase):
    pass

class Client(ClientBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Session Models
class SessionBase(BaseModel):
    name: str
    site_id: str
    start_date: datetime
    end_date: Optional[datetime] = None
    status: str = "active"  # active, closed

class SessionCreate(BaseModel):
    name: str
    site_id: str

class Session(SessionBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Order Models
class OrderItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    total: float

class OrderBase(BaseModel):
    client_id: str
    site_id: str
    session_id: Optional[str] = None
    po_number: str
    items: List[OrderItem]
    total_amount: float
    status: str = "draft"  # draft, validated, assigned, delivered, cancelled
    assigned_to: Optional[str] = None  # livreur user_id

class OrderCreate(BaseModel):
    client_id: str
    site_id: str
    session_id: Optional[str] = None
    po_number: str
    items: List[OrderItem]

class Order(OrderBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by: Optional[str] = None

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user_doc is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

async def get_current_manager(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Access forbidden: Manager role required")
    return current_user

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=User)
async def register(user_input: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_input.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_dict = user_input.model_dump(exclude={'password'})
    user_obj = User(**user_dict)
    
    doc = user_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['password'] = hash_password(user_input.password)
    
    await db.users.insert_one(doc)
    return user_obj

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user_doc['id']})
    
    # Remove password from response
    user_doc.pop('password', None)
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== SITES ROUTES ====================

@api_router.post("/sites", response_model=Site)
async def create_site(site_input: SiteCreate, current_user: User = Depends(get_current_manager)):
    site_dict = site_input.model_dump()
    site_obj = Site(**site_dict)
    
    doc = site_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.sites.insert_one(doc)
    return site_obj

@api_router.get("/sites", response_model=List[Site])
async def get_sites(current_user: User = Depends(get_current_user)):
    sites = await db.sites.find({}, {"_id": 0}).to_list(1000)
    for site in sites:
        if isinstance(site.get('created_at'), str):
            site['created_at'] = datetime.fromisoformat(site['created_at'])
    return sites

@api_router.get("/sites/{site_id}", response_model=Site)
async def get_site(site_id: str, current_user: User = Depends(get_current_user)):
    site = await db.sites.find_one({"id": site_id}, {"_id": 0})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    if isinstance(site.get('created_at'), str):
        site['created_at'] = datetime.fromisoformat(site['created_at'])
    return Site(**site)

@api_router.put("/sites/{site_id}", response_model=Site)
async def update_site(site_id: str, site_input: SiteCreate, current_user: User = Depends(get_current_manager)):
    result = await db.sites.find_one({"id": site_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Site not found")
    
    update_data = site_input.model_dump()
    await db.sites.update_one({"id": site_id}, {"$set": update_data})
    
    updated_site = await db.sites.find_one({"id": site_id}, {"_id": 0})
    if isinstance(updated_site.get('created_at'), str):
        updated_site['created_at'] = datetime.fromisoformat(updated_site['created_at'])
    return Site(**updated_site)

@api_router.delete("/sites/{site_id}")
async def delete_site(site_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.sites.delete_one({"id": site_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Site not found")
    return {"message": "Site deleted successfully"}

# ==================== SUPPLIERS ROUTES ====================

@api_router.post("/suppliers", response_model=Supplier)
async def create_supplier(supplier_input: SupplierCreate, current_user: User = Depends(get_current_manager)):
    supplier_dict = supplier_input.model_dump()
    supplier_obj = Supplier(**supplier_dict)
    
    doc = supplier_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.suppliers.insert_one(doc)
    return supplier_obj

@api_router.get("/suppliers", response_model=List[Supplier])
async def get_suppliers(current_user: User = Depends(get_current_user)):
    suppliers = await db.suppliers.find({}, {"_id": 0}).to_list(1000)
    for supplier in suppliers:
        if isinstance(supplier.get('created_at'), str):
            supplier['created_at'] = datetime.fromisoformat(supplier['created_at'])
    return suppliers

@api_router.get("/suppliers/{supplier_id}", response_model=Supplier)
async def get_supplier(supplier_id: str, current_user: User = Depends(get_current_user)):
    supplier = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    if isinstance(supplier.get('created_at'), str):
        supplier['created_at'] = datetime.fromisoformat(supplier['created_at'])
    return Supplier(**supplier)

@api_router.put("/suppliers/{supplier_id}", response_model=Supplier)
async def update_supplier(supplier_id: str, supplier_input: SupplierCreate, current_user: User = Depends(get_current_manager)):
    result = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Supplier not found")
    
    update_data = supplier_input.model_dump()
    await db.suppliers.update_one({"id": supplier_id}, {"$set": update_data})
    
    updated_supplier = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    if isinstance(updated_supplier.get('created_at'), str):
        updated_supplier['created_at'] = datetime.fromisoformat(updated_supplier['created_at'])
    return Supplier(**updated_supplier)

@api_router.delete("/suppliers/{supplier_id}")
async def delete_supplier(supplier_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.suppliers.delete_one({"id": supplier_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return {"message": "Supplier deleted successfully"}

# ==================== PRODUCTS ROUTES ====================

@api_router.post("/products", response_model=Product)
async def create_product(product_input: ProductCreate, current_user: User = Depends(get_current_manager)):
    product_dict = product_input.model_dump(exclude={'initial_quantity'})
    product_obj = Product(**product_dict, quantity=product_input.initial_quantity)
    
    doc = product_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.products.insert_one(doc)
    return product_obj

@api_router.get("/products", response_model=List[Product])
async def get_products(site_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {}
    if site_id:
        query["site_id"] = site_id
    
    products = await db.products.find(query, {"_id": 0}).to_list(1000)
    for product in products:
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
        if isinstance(product.get('updated_at'), str):
            product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    return products

@api_router.get("/products/low-stock", response_model=List[Product])
async def get_low_stock_products(site_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    pipeline = [
        {"$addFields": {"is_low_stock": {"$lte": ["$quantity", "$low_stock_threshold"]}}},
        {"$match": {"is_low_stock": True}}
    ]
    
    if site_id:
        pipeline.insert(0, {"$match": {"site_id": site_id}})
    
    products = await db.products.aggregate(pipeline).to_list(1000)
    for product in products:
        product.pop('_id', None)
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
        if isinstance(product.get('updated_at'), str):
            product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    return products

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str, current_user: User = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if isinstance(product.get('created_at'), str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    if isinstance(product.get('updated_at'), str):
        product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    return Product(**product)

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_input: ProductCreate, current_user: User = Depends(get_current_manager)):
    result = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    
    update_data = product_input.model_dump(exclude={'initial_quantity'})
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.products.update_one({"id": product_id}, {"$set": update_data})
    
    updated_product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if isinstance(updated_product.get('created_at'), str):
        updated_product['created_at'] = datetime.fromisoformat(updated_product['created_at'])
    if isinstance(updated_product.get('updated_at'), str):
        updated_product['updated_at'] = datetime.fromisoformat(updated_product['updated_at'])
    return Product(**updated_product)

@api_router.patch("/products/{product_id}/quantity")
async def update_product_quantity(product_id: str, quantity: int, current_user: User = Depends(get_current_manager)):
    result = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    
    await db.products.update_one(
        {"id": product_id}, 
        {"$set": {"quantity": quantity, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Quantity updated successfully", "new_quantity": quantity}

class ProductPartialUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    sale_price: Optional[float] = None
    category_id: Optional[str] = None
    visible_on_shop: Optional[bool] = None
    low_stock_threshold: Optional[int] = None

@api_router.patch("/products/{product_id}")
async def patch_product(product_id: str, update_data: ProductPartialUpdate, current_user: User = Depends(get_current_manager)):
    """Partial update of a product - only updates provided fields"""
    result = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Only include fields that are not None
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.products.update_one({"id": product_id}, {"$set": update_dict})
    
    updated_product = await db.products.find_one({"id": product_id}, {"_id": 0})
    return updated_product

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

# Upload product image
@api_router.post("/products/{product_id}/upload-image")
async def upload_product_image(product_id: str, file: UploadFile = File(...), current_user: User = Depends(get_current_manager)):
    # Check if product exists
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Validate file type
    allowed_extensions = [".jpg", ".jpeg", ".png", ".webp"]
    file_extension = os.path.splitext(file.filename)[1].lower()
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: jpg, jpeg, png, webp")
    
    # Generate unique filename
    filename = f"{product_id}{file_extension}"
    file_path = f"/app/backend/uploads/products/{filename}"
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Update product with image URL
    image_url = f"/uploads/products/{filename}"
    await db.products.update_one(
        {"id": product_id},
        {"$set": {"image_url": image_url, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Image uploaded successfully", "image_url": image_url}

# ==================== CLIENTS ROUTES ====================

@api_router.post("/clients", response_model=Client)
async def create_client(client_input: ClientCreate, current_user: User = Depends(get_current_manager)):
    client_dict = client_input.model_dump()
    client_obj = Client(**client_dict)
    
    doc = client_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.clients.insert_one(doc)
    return client_obj

@api_router.get("/clients", response_model=List[Client])
async def get_clients(site_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {}
    if site_id:
        query["site_id"] = site_id
    
    clients = await db.clients.find(query, {"_id": 0}).to_list(1000)
    for client in clients:
        if isinstance(client.get('created_at'), str):
            client['created_at'] = datetime.fromisoformat(client['created_at'])
    return clients

@api_router.get("/clients/{client_id}", response_model=Client)
async def get_client(client_id: str, current_user: User = Depends(get_current_user)):
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if isinstance(client.get('created_at'), str):
        client['created_at'] = datetime.fromisoformat(client['created_at'])
    return Client(**client)

@api_router.put("/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client_input: ClientCreate, current_user: User = Depends(get_current_manager)):
    result = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    
    update_data = client_input.model_dump()
    await db.clients.update_one({"id": client_id}, {"$set": update_data})
    
    updated_client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if isinstance(updated_client.get('created_at'), str):
        updated_client['created_at'] = datetime.fromisoformat(updated_client['created_at'])
    return Client(**updated_client)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.clients.delete_one({"id": client_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    return {"message": "Client deleted successfully"}

# ==================== SESSIONS ROUTES ====================

@api_router.post("/sessions", response_model=Session)
async def create_session(session_input: SessionCreate, current_user: User = Depends(get_current_manager)):
    # Check if there's an active session for this site
    active_session = await db.sessions.find_one({"site_id": session_input.site_id, "status": "active"})
    if active_session:
        raise HTTPException(status_code=400, detail="An active session already exists for this site")
    
    session_dict = session_input.model_dump()
    session_obj = Session(**session_dict, start_date=datetime.now(timezone.utc), status="active")
    
    doc = session_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['start_date'] = doc['start_date'].isoformat()
    
    await db.sessions.insert_one(doc)
    return session_obj

@api_router.get("/sessions", response_model=List[Session])
async def get_sessions(site_id: Optional[str] = None, status: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {}
    if site_id:
        query["site_id"] = site_id
    if status:
        query["status"] = status
    
    sessions = await db.sessions.find(query, {"_id": 0}).to_list(1000)
    for session in sessions:
        if isinstance(session.get('created_at'), str):
            session['created_at'] = datetime.fromisoformat(session['created_at'])
        if isinstance(session.get('start_date'), str):
            session['start_date'] = datetime.fromisoformat(session['start_date'])
        if session.get('end_date') and isinstance(session.get('end_date'), str):
            session['end_date'] = datetime.fromisoformat(session['end_date'])
    return sessions

@api_router.get("/sessions/{session_id}", response_model=Session)
async def get_session(session_id: str, current_user: User = Depends(get_current_user)):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if isinstance(session.get('created_at'), str):
        session['created_at'] = datetime.fromisoformat(session['created_at'])
    if isinstance(session.get('start_date'), str):
        session['start_date'] = datetime.fromisoformat(session['start_date'])
    if session.get('end_date') and isinstance(session.get('end_date'), str):
        session['end_date'] = datetime.fromisoformat(session['end_date'])
    return Session(**session)

@api_router.patch("/sessions/{session_id}/close")
async def close_session(session_id: str, current_user: User = Depends(get_current_manager)):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.get('status') == 'closed':
        raise HTTPException(status_code=400, detail="Session is already closed")
    
    await db.sessions.update_one(
        {"id": session_id}, 
        {"$set": {"status": "closed", "end_date": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Session closed successfully"}

@api_router.delete("/sessions/{session_id}")
async def delete_session(session_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.sessions.delete_one({"id": session_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"message": "Session deleted successfully"}

# ==================== ORDERS ROUTES ====================

@api_router.post("/orders", response_model=Order)
async def create_order(order_input: OrderCreate, current_user: User = Depends(get_current_user)):
    # Calculate total
    total = sum(item.total for item in order_input.items)
    
    order_dict = order_input.model_dump()
    order_obj = Order(**order_dict, total_amount=total, created_by=current_user.id)
    
    doc = order_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.orders.insert_one(doc)
    return order_obj

@api_router.get("/orders", response_model=List[Order])
async def get_orders(
    site_id: Optional[str] = None,
    session_id: Optional[str] = None,
    status: Optional[str] = None,
    assigned_to: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    
    # Livreur can only see orders assigned to them
    if current_user.role == "livreur":
        query["assigned_to"] = current_user.id
    else:
        # Manager filters
        if site_id:
            query["site_id"] = site_id
        if assigned_to:
            query["assigned_to"] = assigned_to
    
    if session_id:
        query["session_id"] = session_id
    if status:
        query["status"] = status
    
    orders = await db.orders.find(query, {"_id": 0}).to_list(1000)
    for order in orders:
        if isinstance(order.get('created_at'), str):
            order['created_at'] = datetime.fromisoformat(order['created_at'])
        if isinstance(order.get('updated_at'), str):
            order['updated_at'] = datetime.fromisoformat(order['updated_at'])
    return orders

@api_router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str, current_user: User = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Livreur can only see their own orders
    if current_user.role == "livreur" and order.get('assigned_to') != current_user.id:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    if isinstance(order.get('created_at'), str):
        order['created_at'] = datetime.fromisoformat(order['created_at'])
    if isinstance(order.get('updated_at'), str):
        order['updated_at'] = datetime.fromisoformat(order['updated_at'])
    return Order(**order)

@api_router.patch("/orders/{order_id}/validate")
async def validate_order(order_id: str, current_user: User = Depends(get_current_manager)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('status') != 'draft':
        raise HTTPException(status_code=400, detail="Only draft orders can be validated")
    
    # Check stock availability and update quantities
    for item in order['items']:
        product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item['product_name']} not found")
        
        if product['quantity'] < item['quantity']:
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient stock for {item['product_name']}. Available: {product['quantity']}, Required: {item['quantity']}"
            )
        
        # Decrement stock
        new_quantity = product['quantity'] - item['quantity']
        await db.products.update_one(
            {"id": item['product_id']}, 
            {"$set": {"quantity": new_quantity, "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
    
    # Update order status
    await db.orders.update_one(
        {"id": order_id}, 
        {"$set": {"status": "validated", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Order validated successfully"}

@api_router.patch("/orders/{order_id}/assign")
async def assign_order(order_id: str, livreur_id: str, current_user: User = Depends(get_current_manager)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('status') != 'validated':
        raise HTTPException(status_code=400, detail="Only validated orders can be assigned")
    
    # Check if livreur exists
    livreur = await db.users.find_one({"id": livreur_id, "role": "livreur"}, {"_id": 0})
    if not livreur:
        raise HTTPException(status_code=404, detail="Livreur not found")
    
    await db.orders.update_one(
        {"id": order_id}, 
        {"$set": {"status": "assigned", "assigned_to": livreur_id, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Order assigned successfully"}

@api_router.patch("/orders/{order_id}/deliver")
async def deliver_order(order_id: str, current_user: User = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Livreur can only deliver their own orders
    if current_user.role == "livreur" and order.get('assigned_to') != current_user.id:
        raise HTTPException(status_code=403, detail="You can only deliver orders assigned to you")
    
    if order.get('status') != 'assigned':
        raise HTTPException(status_code=400, detail="Only assigned orders can be delivered")
    
    await db.orders.update_one(
        {"id": order_id}, 
        {"$set": {"status": "delivered", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Order delivered successfully"}

@api_router.patch("/orders/{order_id}/cancel")
async def cancel_order(order_id: str, current_user: User = Depends(get_current_manager)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('status') in ['delivered', 'cancelled']:
        raise HTTPException(status_code=400, detail="Cannot cancel delivered or already cancelled orders")
    
    # If order was validated, restore stock
    if order.get('status') in ['validated', 'assigned']:
        for item in order['items']:
            product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
            if product:
                new_quantity = product['quantity'] + item['quantity']
                await db.products.update_one(
                    {"id": item['product_id']}, 
                    {"$set": {"quantity": new_quantity, "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
    
    await db.orders.update_one(
        {"id": order_id}, 
        {"$set": {"status": "cancelled", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Order cancelled successfully"}

@api_router.delete("/orders/{order_id}")
async def delete_order(order_id: str, current_user: User = Depends(get_current_manager)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Only draft orders can be deleted
    if order.get('status') != 'draft':
        raise HTTPException(status_code=400, detail="Only draft orders can be deleted")
    
    result = await db.orders.delete_one({"id": order_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"message": "Order deleted successfully"}

# ==================== DASHBOARD & REPORTS ====================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(site_id: Optional[str] = None, current_user: User = Depends(get_current_manager)):
    query = {}
    if site_id:
        query["site_id"] = site_id
    
    # Total products
    total_products = await db.products.count_documents(query)
    
    # Total clients
    total_clients = await db.clients.count_documents(query)
    
    # Total orders (excluding cancelled)
    order_query = query.copy()
    order_query["status"] = {"$ne": "cancelled"}
    total_orders = await db.orders.count_documents(order_query)
    
    # Total sales (validated + assigned + delivered)
    sales_query = query.copy()
    sales_query["status"] = {"$in": ["validated", "assigned", "delivered"]}
    orders = await db.orders.find(sales_query, {"_id": 0, "total_amount": 1}).to_list(10000)
    total_sales = sum(order['total_amount'] for order in orders)
    
    # Low stock products
    low_stock_pipeline = [
        {"$addFields": {"is_low_stock": {"$lte": ["$quantity", "$low_stock_threshold"]}}},
        {"$match": {"is_low_stock": True}}
    ]
    if site_id:
        low_stock_pipeline.insert(0, {"$match": {"site_id": site_id}})
    
    low_stock_count = len(await db.products.aggregate(low_stock_pipeline).to_list(1000))
    
    return {
        "total_products": total_products,
        "total_clients": total_clients,
        "total_orders": total_orders,
        "total_sales": total_sales,
        "low_stock_alerts": low_stock_count
    }

@api_router.get("/reports/session/{session_id}")
async def get_session_report(session_id: str, current_user: User = Depends(get_current_manager)):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Get all orders for this session
    orders = await db.orders.find(
        {"session_id": session_id, "status": {"$in": ["validated", "assigned", "delivered"]}},
        {"_id": 0}
    ).to_list(10000)
    
    total_sales = sum(order['total_amount'] for order in orders)
    total_orders = len(orders)
    
    # Product statistics
    product_stats = {}
    for order in orders:
        for item in order['items']:
            if item['product_id'] not in product_stats:
                product_stats[item['product_id']] = {
                    "product_name": item['product_name'],
                    "quantity_sold": 0,
                    "total_revenue": 0
                }
            product_stats[item['product_id']]['quantity_sold'] += item['quantity']
            product_stats[item['product_id']]['total_revenue'] += item['total']
    
    return {
        "session": session,
        "total_sales": total_sales,
        "total_orders": total_orders,
        "product_statistics": list(product_stats.values()),
        "orders": orders
    }

@api_router.get("/reports/client/{client_id}/session/{session_id}")
async def get_client_session_invoice(client_id: str, session_id: str, current_user: User = Depends(get_current_manager)):
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Get client orders for this session
    orders = await db.orders.find(
        {"client_id": client_id, "session_id": session_id, "status": {"$in": ["validated", "assigned", "delivered"]}},
        {"_id": 0}
    ).to_list(1000)
    
    total_amount = sum(order['total_amount'] for order in orders)
    
    # Get product purchase prices for profitability analysis
    product_details = []
    for order in orders:
        for item in order['items']:
            product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
            if product and product.get('suppliers'):
                # Get the first supplier's purchase price
                purchase_price = product['suppliers'][0]['purchase_price'] if product['suppliers'] else 0
                product_details.append({
                    "product_name": item['product_name'],
                    "quantity": item['quantity'],
                    "sale_price": item['unit_price'],
                    "purchase_price": purchase_price,
                    "total_sale": item['total'],
                    "total_cost": purchase_price * item['quantity'],
                    "profit": item['total'] - (purchase_price * item['quantity'])
                })
    
    return {
        "client": client,
        "session": session,
        "orders": orders,
        "total_amount": total_amount,
        "product_details": product_details
    }

@api_router.get("/reports/profitability")
async def get_profitability_report(
    site_id: Optional[str] = None,
    session_id: Optional[str] = None,
    current_user: User = Depends(get_current_manager)
):
    query = {"status": {"$in": ["validated", "assigned", "delivered"]}}
    if site_id:
        query["site_id"] = site_id
    if session_id:
        query["session_id"] = session_id
    
    orders = await db.orders.find(query, {"_id": 0}).to_list(10000)
    
    client_profitability = {}
    
    for order in orders:
        client_id = order['client_id']
        if client_id not in client_profitability:
            client = await db.clients.find_one({"id": client_id}, {"_id": 0})
            client_profitability[client_id] = {
                "client_name": client['name'] if client else "Unknown",
                "products": [],
                "total_sales": 0,
                "total_cost": 0,
                "total_profit": 0
            }
        
        for item in order['items']:
            product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
            purchase_price = 0
            if product and product.get('suppliers'):
                purchase_price = product['suppliers'][0]['purchase_price'] if product['suppliers'] else 0
            
            item_cost = purchase_price * item['quantity']
            item_profit = item['total'] - item_cost
            
            client_profitability[client_id]['products'].append({
                "product_name": item['product_name'],
                "quantity": item['quantity'],
                "sale_price": item['unit_price'],
                "purchase_price": purchase_price,
                "total_sale": item['total'],
                "total_cost": item_cost,
                "profit": item_profit
            })
            
            client_profitability[client_id]['total_sales'] += item['total']
            client_profitability[client_id]['total_cost'] += item_cost
            client_profitability[client_id]['total_profit'] += item_profit
    
    return {"clients": list(client_profitability.values())}

# ==================== USERS MANAGEMENT ====================

@api_router.get("/users", response_model=List[User])
async def get_users(role: Optional[str] = None, current_user: User = Depends(get_current_manager)):
    query = {}
    if role:
        query["role"] = role
    
    users = await db.users.find(query, {"_id": 0, "password": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

# ==================== E-COMMERCE PUBLIC ROUTES ====================

# Get shop products (public - no auth required)
@api_router.get("/shop/products", response_model=List[Product])
async def get_shop_products(category: Optional[str] = None, category_id: Optional[str] = None):
    query = {"visible_on_shop": True, "quantity": {"$gt": 0}}
    if category_id:
        query["category_id"] = category_id
    elif category:
        # Fallback to category name matching for backward compatibility
        query["category"] = category
    
    products = await db.products.find(query, {"_id": 0}).to_list(1000)
    
    for product in products:
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
        if isinstance(product.get('updated_at'), str):
            product['updated_at'] = datetime.fromisoformat(product['updated_at'])
    
    return products


class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int = 0

class CategoryCreate(CategoryBase):
    pass

class Category(CategoryBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Banner Models
class BannerBase(BaseModel):
    title: str
    description: Optional[str] = None
    image_url: str
    link_url: Optional[str] = None
    display_order: int = 0
    active: bool = True

class BannerCreate(BannerBase):
    pass

class Banner(BannerBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Featured Products Models
class FeaturedTag(BaseModel):
    name: str
    tag: str
    display_order: int = 0

# Media Content Models
class MediaContentBase(BaseModel):
    title: str
    description: str
    image_url: Optional[str] = None
    product_tags: List[str] = []
    display_order: int = 0
    active: bool = True

class MediaContentCreate(MediaContentBase):
    pass

class MediaContent(MediaContentBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Guest order model
class GuestOrderItem(BaseModel):
    product_id: str
    quantity: int

class GuestOrderCreate(BaseModel):
    customer_name: str
    customer_email: EmailStr
    customer_phone: str
    customer_address: str
    items: List[GuestOrderItem]
    notes: Optional[str] = None

# Get categories (public)
@api_router.get("/shop/categories", response_model=List[Category])
async def get_shop_categories():
    categories = await db.categories.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    return categories

# Get banners (public)
@api_router.get("/shop/banners", response_model=List[Banner])
async def get_shop_banners():
    banners = await db.banners.find({"active": True}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for banner in banners:
        if isinstance(banner.get('created_at'), str):
            banner['created_at'] = datetime.fromisoformat(banner['created_at'])
    return banners

# Get featured tags (public)
@api_router.get("/shop/featured-tags")
async def get_featured_tags():
    # Return from settings or hardcoded
    settings = await db.settings.find_one({"key": "featured_tags"}, {"_id": 0})
    if settings:
        return settings.get("value", [])
    return []

# Get media content (public)
@api_router.get("/shop/media-content", response_model=List[MediaContent])
async def get_media_content():
    content = await db.media_content.find({"active": True}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for item in content:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    return content

# ==================== AFEPANOU MODELS ====================

# Category Models

# Create guest order (public - no auth required)
@api_router.post("/shop/orders")
async def create_guest_order(order_input: GuestOrderCreate):
    # Get or create client
    client = await db.clients.find_one({"email": order_input.customer_email}, {"_id": 0})
    
    if not client:
        # Create new client
        default_site = await db.sites.find_one({}, {"_id": 0})
        if not default_site:
            raise HTTPException(status_code=400, detail="No site available. Please contact administrator.")
        
        client_data = {
            "id": str(uuid.uuid4()),
            "name": order_input.customer_name,
            "email": order_input.customer_email,
            "phone": order_input.customer_phone,
            "address": order_input.customer_address,
            "site_id": default_site['id'],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.clients.insert_one(client_data)
        client = client_data
    
    # Build order items with product details
    order_items = []
    total_amount = 0
    default_site = await db.sites.find_one({}, {"_id": 0})
    
    for item in order_input.items:
        product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=404, detail=f"Product not found: {item.product_id}")
        
        if product['quantity'] < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product['name']}. Available: {product['quantity']}"
            )
        
        item_total = product['sale_price'] * item.quantity
        order_items.append({
            "product_id": product['id'],
            "product_name": product['name'],
            "quantity": item.quantity,
            "unit_price": product['sale_price'],
            "total": item_total
        })
        total_amount += item_total
    
    # Generate PO number
    last_order = await db.orders.find_one(
        {"po_number": {"$regex": "^WEB-"}},
        {"_id": 0, "po_number": 1},
        sort=[("created_at", -1)]
    )
    
    if last_order:
        last_num = int(last_order['po_number'].split('-')[1])
        po_number = f"WEB-{str(last_num + 1).zfill(4)}"
    else:
        po_number = "WEB-0001"
    
    # Create order with "pending" status
    order_data = {
        "id": str(uuid.uuid4()),
        "client_id": client['id'],
        "site_id": default_site['id'],
        "session_id": None,
        "po_number": po_number,
        "items": order_items,
        "total_amount": total_amount,
        "status": "pending",  # New status for web orders
        "assigned_to": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "created_by": None,
        "notes": order_input.notes
    }
    
    await db.orders.insert_one(order_data)
    
    return {
        "message": "Order created successfully",
        "po_number": po_number,
        "total_amount": total_amount
    }

# Create order with MonCash payment proof upload (public)
from fastapi import Form

@api_router.post("/shop/orders/moncash")
async def create_order_with_moncash_proof(
    payment_proof: UploadFile = File(...),
    customer_name: str = Form(...),
    customer_email: str = Form(None),
    customer_phone: str = Form(...),
    delivery_address: str = Form(...),
    notes: str = Form(None),
    total_amount: float = Form(...),
    items: str = Form(...)  # JSON string of items
):
    import json
    
    # Parse items from JSON string
    try:
        items_data = json.loads(items)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid items format")
    
    # Validate and save payment proof image
    allowed_extensions = [".jpg", ".jpeg", ".png", ".webp"]
    file_extension = os.path.splitext(payment_proof.filename)[1].lower()
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: jpg, jpeg, png, webp")
    
    # Generate unique filename
    proof_filename = f"moncash_proof_{str(uuid.uuid4())}{file_extension}"
    proof_path = f"/app/backend/uploads/payments/{proof_filename}"
    
    # Ensure directory exists
    os.makedirs("/app/backend/uploads/payments", exist_ok=True)
    
    # Save the file
    with open(proof_path, "wb") as buffer:
        shutil.copyfileobj(payment_proof.file, buffer)
    
    payment_proof_url = f"/uploads/payments/{proof_filename}"
    
    # Get or create client
    client_data = None
    if customer_email:
        client_data = await db.clients.find_one({"email": customer_email}, {"_id": 0})
    
    if not client_data:
        # Create new client
        default_site = await db.sites.find_one({}, {"_id": 0})
        if not default_site:
            raise HTTPException(status_code=400, detail="No site available. Please contact administrator.")
        
        client_data = {
            "id": str(uuid.uuid4()),
            "name": customer_name,
            "email": customer_email or "",
            "phone": customer_phone,
            "address": delivery_address,
            "site_id": default_site['id'],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.clients.insert_one(client_data)
    
    default_site = await db.sites.find_one({}, {"_id": 0})
    
    # Generate PO number
    last_order = await db.orders.find_one(
        {"po_number": {"$regex": "^WEB-"}},
        {"_id": 0, "po_number": 1},
        sort=[("created_at", -1)]
    )
    
    if last_order:
        try:
            last_num = int(last_order['po_number'].split('-')[1])
            po_number = f"WEB-{str(last_num + 1).zfill(4)}"
        except:
            po_number = f"WEB-{datetime.now().strftime('%Y%m%d%H%M%S')}"
    else:
        po_number = "WEB-0001"
    
    # Create order with "pending_payment_verification" status
    order_data = {
        "id": str(uuid.uuid4()),
        "client_id": client_data['id'],
        "site_id": default_site['id'] if default_site else None,
        "session_id": None,
        "po_number": po_number,
        "items": items_data,
        "total_amount": total_amount,
        "status": "pending_payment_verification",
        "payment_method": "moncash",
        "payment_proof_url": payment_proof_url,
        "assigned_to": None,
        "delivery_address": delivery_address,
        "customer_phone": customer_phone,
        "customer_name": customer_name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "created_by": None,
        "notes": notes
    }
    
    await db.orders.insert_one(order_data)
    
    return {
        "message": "Kòmand ou soumèt avèk siksè! N ap verifye peman an.",
        "order_number": po_number,
        "total_amount": total_amount,
        "status": "pending_payment_verification"
    }

# Endpoint to verify MonCash payment (admin only)
@api_router.patch("/orders/{order_id}/verify-payment")
async def verify_moncash_payment(order_id: str, current_user: User = Depends(get_current_manager)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('status') != 'pending_payment_verification':
        raise HTTPException(status_code=400, detail="This order is not pending payment verification")
    
    # Update status to "pending" (validated payment, ready for processing)
    await db.orders.update_one(
        {"id": order_id}, 
        {"$set": {
            "status": "pending", 
            "payment_verified": True,
            "payment_verified_at": datetime.now(timezone.utc).isoformat(),
            "payment_verified_by": current_user.id,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Payment verified successfully. Order is now pending."}

# Endpoint to reject MonCash payment (admin only)
@api_router.patch("/orders/{order_id}/reject-payment")
async def reject_moncash_payment(order_id: str, reason: str = "", current_user: User = Depends(get_current_manager)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('status') != 'pending_payment_verification':
        raise HTTPException(status_code=400, detail="This order is not pending payment verification")
    
    await db.orders.update_one(
        {"id": order_id}, 
        {"$set": {
            "status": "payment_rejected", 
            "payment_rejection_reason": reason,
            "payment_rejected_at": datetime.now(timezone.utc).isoformat(),
            "payment_rejected_by": current_user.id,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Payment rejected.", "reason": reason}

# ==================== CURRENCY EXCHANGE RATE SYSTEM ====================

# Default exchange rate HTG to USD (can be updated by admin)
DEFAULT_HTG_TO_USD_RATE = 132.0  # 1 USD = 132 HTG (approximate current rate)

class ExchangeRateUpdate(BaseModel):
    htg_to_usd_rate: float
    notes: Optional[str] = None

# Get current exchange rate (public)
@api_router.get("/settings/exchange-rate")
async def get_exchange_rate():
    """Get the current HTG to USD exchange rate"""
    rate_setting = await db.settings.find_one({"key": "htg_to_usd_rate"}, {"_id": 0})
    
    if rate_setting:
        return {
            "htg_to_usd_rate": rate_setting.get("value", DEFAULT_HTG_TO_USD_RATE),
            "last_updated": rate_setting.get("updated_at"),
            "notes": rate_setting.get("notes", "")
        }
    
    return {
        "htg_to_usd_rate": DEFAULT_HTG_TO_USD_RATE,
        "last_updated": None,
        "notes": "Taux par défaut"
    }

# Update exchange rate (admin only)
@api_router.put("/settings/exchange-rate")
async def update_exchange_rate(rate_data: ExchangeRateUpdate, current_user: User = Depends(get_current_manager)):
    """Update the HTG to USD exchange rate (admin only)"""
    if rate_data.htg_to_usd_rate <= 0:
        raise HTTPException(status_code=400, detail="Le taux de change doit être positif")
    
    await db.settings.update_one(
        {"key": "htg_to_usd_rate"},
        {"$set": {
            "key": "htg_to_usd_rate",
            "value": rate_data.htg_to_usd_rate,
            "notes": rate_data.notes or "",
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "updated_by": current_user.id
        }},
        upsert=True
    )
    
    return {
        "message": "Taux de change mis à jour avec succès",
        "htg_to_usd_rate": rate_data.htg_to_usd_rate
    }

# Helper function to convert HTG to USD
async def convert_htg_to_usd(amount_htg: float) -> tuple:
    """Convert HTG to USD and return (usd_amount, rate_used)"""
    rate_setting = await db.settings.find_one({"key": "htg_to_usd_rate"}, {"_id": 0})
    rate = rate_setting.get("value", DEFAULT_HTG_TO_USD_RATE) if rate_setting else DEFAULT_HTG_TO_USD_RATE
    usd_amount = round(amount_htg / rate, 2)
    return usd_amount, rate

# ==================== PAYPAL PAYMENT ROUTES ====================

import paypalrestsdk

# Configure PayPal SDK
paypal_mode = os.environ.get('PAYPAL_MODE', 'sandbox')
paypal_client_id = os.environ.get('PAYPAL_CLIENT_ID', '')
paypal_client_secret = os.environ.get('PAYPAL_CLIENT_SECRET', '')

if paypal_client_id and paypal_client_secret:
    paypalrestsdk.configure({
        "mode": paypal_mode,
        "client_id": paypal_client_id,
        "client_secret": paypal_client_secret
    })

class PayPalOrderCreate(BaseModel):
    total_amount_htg: float  # Amount in HTG (Gourdes)
    order_id: Optional[str] = None
    description: Optional[str] = "Afepanou - Commande"
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    customer_email: Optional[str] = None
    delivery_address: Optional[str] = None
    items: Optional[List[Dict[str, Any]]] = None
    notes: Optional[str] = None

class PayPalCaptureRequest(BaseModel):
    payment_id: str
    payer_id: str
    order_id: Optional[str] = None

# Get PayPal configuration (public - for frontend)
@api_router.get("/paypal/config")
async def get_paypal_config():
    """Get PayPal configuration including exchange rate for frontend"""
    rate_setting = await db.settings.find_one({"key": "htg_to_usd_rate"}, {"_id": 0})
    exchange_rate = rate_setting.get("value", DEFAULT_HTG_TO_USD_RATE) if rate_setting else DEFAULT_HTG_TO_USD_RATE
    
    return {
        "client_id": paypal_client_id,
        "mode": paypal_mode,
        "is_configured": bool(paypal_client_id and paypal_client_secret),
        "exchange_rate": exchange_rate,
        "currency_from": "HTG",
        "currency_to": "USD"
    }

# Create PayPal order with automatic HTG to USD conversion
@api_router.post("/paypal/orders")
async def create_paypal_order(order_data: PayPalOrderCreate):
    """Create a PayPal order with automatic HTG to USD conversion"""
    if not paypal_client_id or not paypal_client_secret:
        raise HTTPException(status_code=400, detail="PayPal non configuré. Veuillez contacter l'administrateur.")
    
    try:
        # Convert HTG to USD
        usd_amount, rate_used = await convert_htg_to_usd(order_data.total_amount_htg)
        
        if usd_amount < 1.00:
            raise HTTPException(status_code=400, detail="Montant trop faible pour PayPal (minimum ~132 HTG)")
        
        # Create internal order first if items provided
        internal_order_id = None
        if order_data.items and order_data.customer_name:
            # Get or create client
            default_site = await db.sites.find_one({}, {"_id": 0})
            client_data = None
            
            if order_data.customer_email:
                client_data = await db.clients.find_one({"email": order_data.customer_email}, {"_id": 0})
            
            if not client_data:
                client_data = {
                    "id": str(uuid.uuid4()),
                    "name": order_data.customer_name,
                    "email": order_data.customer_email or "",
                    "phone": order_data.customer_phone or "",
                    "address": order_data.delivery_address or "",
                    "site_id": default_site['id'] if default_site else "",
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                await db.clients.insert_one(client_data)
            
            # Generate PO number
            last_order = await db.orders.find_one(
                {"po_number": {"$regex": "^PP-"}},
                {"_id": 0, "po_number": 1},
                sort=[("created_at", -1)]
            )
            
            if last_order:
                try:
                    last_num = int(last_order['po_number'].split('-')[1])
                    po_number = f"PP-{str(last_num + 1).zfill(4)}"
                except:
                    po_number = f"PP-{datetime.now().strftime('%Y%m%d%H%M%S')}"
            else:
                po_number = "PP-0001"
            
            internal_order_id = str(uuid.uuid4())
            
            # Create order with pending_paypal status
            order_doc = {
                "id": internal_order_id,
                "client_id": client_data['id'],
                "site_id": default_site['id'] if default_site else None,
                "session_id": None,
                "po_number": po_number,
                "items": order_data.items,
                "total_amount": order_data.total_amount_htg,
                "total_amount_usd": usd_amount,
                "exchange_rate_used": rate_used,
                "status": "pending_paypal",
                "payment_method": "paypal",
                "assigned_to": None,
                "delivery_address": order_data.delivery_address,
                "customer_phone": order_data.customer_phone,
                "customer_name": order_data.customer_name,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "created_by": None,
                "notes": order_data.notes
            }
            await db.orders.insert_one(order_doc)
        
        # Create PayPal payment
        payment = paypalrestsdk.Payment({
            "intent": "sale",
            "payer": {
                "payment_method": "paypal"
            },
            "transactions": [{
                "amount": {
                    "total": f"{usd_amount:.2f}",
                    "currency": "USD"
                },
                "description": f"{order_data.description} ({order_data.total_amount_htg:.0f} HTG)",
                "custom": internal_order_id or order_data.order_id or ""
            }]
        })

        if payment.create():
            # Update order with PayPal payment ID
            if internal_order_id:
                await db.orders.update_one(
                    {"id": internal_order_id},
                    {"$set": {"paypal_payment_id": payment.id}}
                )
            
            return {
                "id": payment.id,
                "status": "CREATED",
                "order_id": internal_order_id,
                "amount_htg": order_data.total_amount_htg,
                "amount_usd": usd_amount,
                "exchange_rate": rate_used
            }
        else:
            # Clean up order if PayPal failed
            if internal_order_id:
                await db.orders.delete_one({"id": internal_order_id})
            raise HTTPException(status_code=400, detail=f"Erreur PayPal: {payment.error}")
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")

# Capture/Execute PayPal payment
@api_router.post("/paypal/orders/{payment_id}/capture")
async def capture_paypal_order(payment_id: str, payer_id: str, order_id: Optional[str] = None):
    """Capture a PayPal payment after user approval"""
    if not paypal_client_id or not paypal_client_secret:
        raise HTTPException(status_code=400, detail="PayPal non configuré")
    
    try:
        payment = paypalrestsdk.Payment.find(payment_id)
        
        if payment.execute({"payer_id": payer_id}):
            # Get internal order ID from payment custom field or parameter
            internal_order_id = order_id
            if payment.transactions and payment.transactions[0].custom:
                internal_order_id = payment.transactions[0].custom
            
            # Update order status
            if internal_order_id:
                await db.orders.update_one(
                    {"id": internal_order_id},
                    {"$set": {
                        "status": "validated",
                        "payment_verified": True,
                        "paypal_payer_id": payer_id,
                        "payment_verified_at": datetime.now(timezone.utc).isoformat(),
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                # Get order details for response
                order = await db.orders.find_one({"id": internal_order_id}, {"_id": 0})
                return {
                    "id": payment.id,
                    "status": "COMPLETED",
                    "order_number": order.get("po_number") if order else None,
                    "message": "Peman regle avèk siksè!"
                }
            
            return {
                "id": payment.id,
                "status": "COMPLETED",
                "message": "Peman regle avèk siksè!"
            }
        else:
            raise HTTPException(status_code=400, detail=f"Erreur PayPal: {payment.error}")
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")

# Get PayPal payment settings (admin)
@api_router.get("/settings/paypal")
async def get_paypal_settings(current_user: User = Depends(get_current_manager)):
    """Get PayPal settings for admin dashboard"""
    rate_setting = await db.settings.find_one({"key": "htg_to_usd_rate"}, {"_id": 0})
    exchange_rate = rate_setting.get("value", DEFAULT_HTG_TO_USD_RATE) if rate_setting else DEFAULT_HTG_TO_USD_RATE
    
    return {
        "mode": paypal_mode,
        "client_id": paypal_client_id[:20] + "..." if paypal_client_id else "Non configuré",
        "is_configured": bool(paypal_client_id and paypal_client_secret),
        "exchange_rate": exchange_rate,
        "instructions": {
            "sandbox": "Mode test activé. Utilisez des comptes sandbox PayPal pour tester.",
            "live": "Mode production. Les paiements réels seront traités."
        },
        "currency_info": "Les montants sont convertis automatiquement de HTG en USD selon le taux configuré.",
        "switch_instructions": "Pour passer en mode production, modifiez PAYPAL_MODE='live' dans le fichier .env du backend."
    }

# Include the router in the main app



# Include the router in the main app

# Import AFEPANOU routes
from afepanou_routes import afepanou_router
api_router.include_router(afepanou_router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
# ==================== AFEPANOU ADMIN ROUTES ====================

# Categories CRUD
@api_router.post("/categories", response_model=Category)
async def create_category(cat_input: CategoryCreate, current_user: User = Depends(get_current_manager)):
    cat_dict = cat_input.model_dump()
    cat_obj = Category(**cat_dict)
    doc = cat_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.categories.insert_one(doc)
    return cat_obj

@api_router.get("/categories", response_model=List[Category])
async def get_categories(current_user: User = Depends(get_current_manager)):
    categories = await db.categories.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    return categories

@api_router.put("/categories/{cat_id}", response_model=Category)
async def update_category(cat_id: str, cat_input: CategoryCreate, current_user: User = Depends(get_current_manager)):
    result = await db.categories.find_one({"id": cat_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    await db.categories.update_one({"id": cat_id}, {"$set": cat_input.model_dump()})
    updated = await db.categories.find_one({"id": cat_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Category(**updated)

@api_router.delete("/categories/{cat_id}")
async def delete_category(cat_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.categories.delete_one({"id": cat_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

# Banners CRUD
@api_router.post("/banners", response_model=Banner)
async def create_banner(banner_input: BannerCreate, current_user: User = Depends(get_current_manager)):
    banner_dict = banner_input.model_dump()
    banner_obj = Banner(**banner_dict)
    doc = banner_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.banners.insert_one(doc)
    return banner_obj

@api_router.get("/banners", response_model=List[Banner])
async def get_banners(current_user: User = Depends(get_current_manager)):
    banners = await db.banners.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for banner in banners:
        if isinstance(banner.get('created_at'), str):
            banner['created_at'] = datetime.fromisoformat(banner['created_at'])
    return banners

@api_router.put("/banners/{banner_id}", response_model=Banner)
async def update_banner(banner_id: str, banner_input: BannerCreate, current_user: User = Depends(get_current_manager)):
    result = await db.banners.find_one({"id": banner_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Banner not found")
    await db.banners.update_one({"id": banner_id}, {"$set": banner_input.model_dump()})
    updated = await db.banners.find_one({"id": banner_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Banner(**updated)

@api_router.delete("/banners/{banner_id}")
async def delete_banner(banner_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.banners.delete_one({"id": banner_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Banner not found")
    return {"message": "Banner deleted"}

@api_router.post("/banners/{banner_id}/upload-image")
async def upload_banner_image(banner_id: str, file: UploadFile = File(...), current_user: User = Depends(get_current_manager)):
    banner = await db.banners.find_one({"id": banner_id}, {"_id": 0})
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    
    allowed_extensions = [".jpg", ".jpeg", ".png", ".webp"]
    file_extension = os.path.splitext(file.filename)[1].lower()
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file type")
    
    filename = f"banner_{banner_id}{file_extension}"
    file_path = f"/app/backend/uploads/banners/{filename}"
    os.makedirs("/app/backend/uploads/banners", exist_ok=True)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    image_url = f"/uploads/banners/{filename}"
    await db.banners.update_one({"id": banner_id}, {"$set": {"image_url": image_url}})
    
    return {"message": "Image uploaded", "image_url": image_url}

# Media Content CRUD
@api_router.post("/media-content", response_model=MediaContent)
async def create_media_content(content_input: MediaContentCreate, current_user: User = Depends(get_current_manager)):
    content_dict = content_input.model_dump()
    content_obj = MediaContent(**content_dict)
    doc = content_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.media_content.insert_one(doc)
    return content_obj

@api_router.get("/media-content", response_model=List[MediaContent])
async def get_media_content_admin(current_user: User = Depends(get_current_manager)):
    content = await db.media_content.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for item in content:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    return content

@api_router.put("/media-content/{content_id}", response_model=MediaContent)
async def update_media_content(content_id: str, content_input: MediaContentCreate, current_user: User = Depends(get_current_manager)):
    result = await db.media_content.find_one({"id": content_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Content not found")
    await db.media_content.update_one({"id": content_id}, {"$set": content_input.model_dump()})
    updated = await db.media_content.find_one({"id": content_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return MediaContent(**updated)

@api_router.delete("/media-content/{content_id}")
async def delete_media_content(content_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.media_content.delete_one({"id": content_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"message": "Content deleted"}

@api_router.post("/media-content/{content_id}/upload-image")
async def upload_media_image(content_id: str, file: UploadFile = File(...), current_user: User = Depends(get_current_manager)):
    content = await db.media_content.find_one({"id": content_id}, {"_id": 0})
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")
    
    allowed_extensions = [".jpg", ".jpeg", ".png", ".webp"]
    file_extension = os.path.splitext(file.filename)[1].lower()
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file type")
    
    filename = f"media_{content_id}{file_extension}"
    file_path = f"/app/backend/uploads/media/{filename}"
    os.makedirs("/app/backend/uploads/media", exist_ok=True)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    image_url = f"/uploads/media/{filename}"
    await db.media_content.update_one({"id": content_id}, {"$set": {"image_url": image_url}})
    
    return {"message": "Image uploaded", "image_url": image_url}

# Featured Tags Settings
@api_router.post("/settings/featured-tags")
async def set_featured_tags(tags: List[FeaturedTag], current_user: User = Depends(get_current_manager)):
    await db.settings.update_one(
        {"key": "featured_tags"},
        {"$set": {"key": "featured_tags", "value": [tag.model_dump() for tag in tags]}},
        upsert=True
    )
    return {"message": "Featured tags updated"}

@api_router.get("/settings/featured-tags")
async def get_featured_tags_admin(current_user: User = Depends(get_current_manager)):
    settings = await db.settings.find_one({"key": "featured_tags"}, {"_id": 0})
    if settings:
        return settings.get("value", [])
    return []

