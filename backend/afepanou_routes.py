from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from typing import List
from datetime import datetime, timezone
import os
import shutil

# Import depuis server.py
from server import (
    db, Category, CategoryCreate, Banner, BannerCreate,
    MediaContent, MediaContentCreate, FeaturedTag,
    User, get_current_manager
)

afepanou_router = APIRouter()

# ==================== CATEGORIES CRUD ====================
@afepanou_router.post("/categories", response_model=Category)
async def create_category(cat_input: CategoryCreate, current_user: User = Depends(get_current_manager)):
    cat_dict = cat_input.model_dump()
    cat_obj = Category(**cat_dict)
    doc = cat_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.categories.insert_one(doc)
    return cat_obj

@afepanou_router.get("/categories", response_model=List[Category])
async def get_categories(current_user: User = Depends(get_current_manager)):
    categories = await db.categories.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    return categories

@afepanou_router.put("/categories/{cat_id}", response_model=Category)
async def update_category(cat_id: str, cat_input: CategoryCreate, current_user: User = Depends(get_current_manager)):
    result = await db.categories.find_one({"id": cat_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    await db.categories.update_one({"id": cat_id}, {"$set": cat_input.model_dump()})
    updated = await db.categories.find_one({"id": cat_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Category(**updated)

@afepanou_router.delete("/categories/{cat_id}")
async def delete_category(cat_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.categories.delete_one({"id": cat_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

# Upload category image
@afepanou_router.post("/categories/{cat_id}/upload-image")
async def upload_category_image(cat_id: str, file: UploadFile = File(...), current_user: User = Depends(get_current_manager)):
    category = await db.categories.find_one({"id": cat_id}, {"_id": 0})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    allowed_extensions = [".jpg", ".jpeg", ".png", ".webp"]
    file_extension = os.path.splitext(file.filename)[1].lower()
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file type")
    
    filename = f"category_{cat_id}{file_extension}"
    file_path = f"/app/backend/uploads/categories/{filename}"
    os.makedirs("/app/backend/uploads/categories", exist_ok=True)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    image_url = f"/uploads/categories/{filename}"
    await db.categories.update_one({"id": cat_id}, {"$set": {"image_url": image_url}})
    
    return {"message": "Image uploaded", "image_url": image_url}

# ==================== BANNERS CRUD ====================
@afepanou_router.post("/banners", response_model=Banner)
async def create_banner(banner_input: BannerCreate, current_user: User = Depends(get_current_manager)):
    banner_dict = banner_input.model_dump()
    banner_obj = Banner(**banner_dict)
    doc = banner_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.banners.insert_one(doc)
    return banner_obj

@afepanou_router.get("/banners", response_model=List[Banner])
async def get_banners(current_user: User = Depends(get_current_manager)):
    banners = await db.banners.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for banner in banners:
        if isinstance(banner.get('created_at'), str):
            banner['created_at'] = datetime.fromisoformat(banner['created_at'])
    return banners

@afepanou_router.put("/banners/{banner_id}", response_model=Banner)
async def update_banner(banner_id: str, banner_input: BannerCreate, current_user: User = Depends(get_current_manager)):
    result = await db.banners.find_one({"id": banner_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Banner not found")
    await db.banners.update_one({"id": banner_id}, {"$set": banner_input.model_dump()})
    updated = await db.banners.find_one({"id": banner_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Banner(**updated)

@afepanou_router.delete("/banners/{banner_id}")
async def delete_banner(banner_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.banners.delete_one({"id": banner_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Banner not found")
    return {"message": "Banner deleted"}

@afepanou_router.post("/banners/{banner_id}/upload-image")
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

# ==================== MEDIA CONTENT CRUD ====================
@afepanou_router.post("/media-content", response_model=MediaContent)
async def create_media_content(content_input: MediaContentCreate, current_user: User = Depends(get_current_manager)):
    content_dict = content_input.model_dump()
    content_obj = MediaContent(**content_dict)
    doc = content_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.media_content.insert_one(doc)
    return content_obj

@afepanou_router.get("/media-content", response_model=List[MediaContent])
async def get_media_content_admin(current_user: User = Depends(get_current_manager)):
    content = await db.media_content.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    for item in content:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    return content

@afepanou_router.put("/media-content/{content_id}", response_model=MediaContent)
async def update_media_content(content_id: str, content_input: MediaContentCreate, current_user: User = Depends(get_current_manager)):
    result = await db.media_content.find_one({"id": content_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Content not found")
    await db.media_content.update_one({"id": content_id}, {"$set": content_input.model_dump()})
    updated = await db.media_content.find_one({"id": content_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return MediaContent(**updated)

@afepanou_router.delete("/media-content/{content_id}")
async def delete_media_content(content_id: str, current_user: User = Depends(get_current_manager)):
    result = await db.media_content.delete_one({"id": content_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"message": "Content deleted"}

# Upload media content image
@afepanou_router.post("/media-content/{content_id}/upload-image")
async def upload_media_content_image(content_id: str, file: UploadFile = File(...), current_user: User = Depends(get_current_manager)):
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

# ==================== FEATURED TAGS SETTINGS ====================
@afepanou_router.post("/settings/featured-tags")
async def set_featured_tags(tags: List[FeaturedTag], current_user: User = Depends(get_current_manager)):
    await db.settings.update_one(
        {"key": "featured_tags"},
        {"$set": {"key": "featured_tags", "value": [tag.model_dump() for tag in tags]}},
        upsert=True
    )
    return {"message": "Featured tags updated"}

@afepanou_router.get("/settings/featured-tags")
async def get_featured_tags_admin(current_user: User = Depends(get_current_manager)):
    settings = await db.settings.find_one({"key": "featured_tags"}, {"_id": 0})
    if settings:
        return settings.get("value", [])
    return []
