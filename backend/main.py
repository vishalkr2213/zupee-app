from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
from dotenv import load_dotenv
import openai
import replicate
from supabase import create_client, Client
import uuid
import json

load_dotenv()

app = FastAPI(title="Katha API", description="AI-native collaborative storytelling app")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, set this to your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Supabase
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(supabase_url, supabase_key)

# Initialize OpenAI
openai.api_key = os.getenv("OPENAI_API_KEY")

# Pydantic models
class User(BaseModel):
    id: Optional[str] = None
    username: str
    language: str
    created_at: Optional[str] = None

class Katha(BaseModel):
    id: Optional[str] = None
    title: str
    cover_image_url: Optional[str] = None
    created_by: str
    language: str
    is_active: bool = True
    created_at: Optional[str] = None

class Branch(BaseModel):
    id: Optional[str] = None
    katha_id: str
    parent_branch_id: Optional[str] = None
    user_id: str
    audio_url: str
    transcription: Optional[str] = None
    content: str
    branch_type: str  # "user", "ai_suggestion", "canon"
    ai_style: Optional[str] = None  # "dramatic", "funny", "suspenseful"
    votes: int = 0
    created_at: Optional[str] = None

class AISuggestionRequest(BaseModel):
    branch_content: str
    language: str

class VoteRequest(BaseModel):
    branch_id: str
    user_id: str

# Health check
@app.get("/")
async def root():
    return {"message": "Katha API is running"}

# User endpoints
@app.post("/users", response_model=User)
async def create_user(user: User):
    user_data = user.dict()
    if not user.id:
        user_data["id"] = str(uuid.uuid4())
    
    response = supabase.table("users").insert(user_data).execute()
    
    if response.data:
        return User(**response.data[0])
    else:
        raise HTTPException(status_code=400, detail="Failed to create user")

@app.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    response = supabase.table("users").select("*").eq("id", user_id).execute()
    
    if response.data:
        return User(**response.data[0])
    else:
        raise HTTPException(status_code=404, detail="User not found")

# Katha endpoints
@app.post("/kathas", response_model=Katha)
async def create_katha(katha: Katha):
    katha_data = katha.dict()
    if not katha.id:
        katha_data["id"] = str(uuid.uuid4())
    
    response = supabase.table("kathas").insert(katha_data).execute()
    
    if response.data:
        return Katha(**response.data[0])
    else:
        raise HTTPException(status_code=400, detail="Failed to create katha")

@app.get("/kathas", response_model=List[Katha])
async def get_kathas(language: Optional[str] = None, limit: int = 10):
    query = supabase.table("kathas").select("*").eq("is_active", True).order("created_at", desc=True).limit(limit)
    
    if language:
        query = query.eq("language", language)
    
    response = query.execute()
    return [Katha(**item) for item in response.data] if response.data else []

@app.get("/kathas/{katha_id}", response_model=Katha)
async def get_katha(katha_id: str):
    response = supabase.table("kathas").select("*").eq("id", katha_id).execute()
    
    if response.data:
        return Katha(**response.data[0])
    else:
        raise HTTPException(status_code=404, detail="Katha not found")

# Branch endpoints
@app.post("/branches", response_model=Branch)
async def create_branch(branch: Branch):
    branch_data = branch.dict()
    if not branch.id:
        branch_data["id"] = str(uuid.uuid4())
    
    response = supabase.table("branches").insert(branch_data).execute()
    
    if response.data:
        return Branch(**response.data[0])
    else:
        raise HTTPException(status_code=400, detail="Failed to create branch")

@app.get("/kathas/{katha_id}/branches", response_model=List[Branch])
async def get_katha_branches(katha_id: str):
    response = supabase.table("branches").select("*").eq("katha_id", katha_id).order("created_at", desc=True).execute()
    return [Branch(**item) for item in response.data] if response.data else []

@app.get("/branches/{branch_id}/children", response_model=List[Branch])
async def get_branch_children(branch_id: str):
    response = supabase.table("branches").select("*").eq("parent_branch_id", branch_id).order("votes", desc=True).execute()
    return [Branch(**item) for item in response.data] if response.data else []

# AI endpoints
@app.post("/ai/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    try:
        print(f"Received audio file: {file.filename}")
        print(f"File size: {file.size if hasattr(file, 'size') else 'Unknown'}")
        
        # Save uploaded file temporarily
        temp_file_path = f"temp_{file.filename}"
        with open(temp_file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        print(f"Saved temporary file: {temp_file_path}")
        
        # Transcribe with Whisper
        with open(temp_file_path, "rb") as audio_file:
            print("Sending to OpenAI Whisper...")
            transcript = await openai.Audio.atranscribe(
                model="whisper-1",
                file=audio_file
            )
        
        print(f"Transcription result: '{transcript.text}'")
        
        # Clean up temp file
        os.remove(temp_file_path)
        
        return {"transcription": transcript.text}
    except Exception as e:
        print(f"Transcription error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

@app.post("/ai/suggest-continuations")
async def suggest_continuations(request: AISuggestionRequest):
    try:
        # Debug logging
        print(f"Received AI suggestion request:")
        print(f"Language: {request.language}")
        print(f"Branch content: '{request.branch_content}'")
        
        # Validate input
        if not request.branch_content or request.branch_content.strip() == "":
            raise ValueError("Empty branch content received")
        
        prompt = f"""
        Given this story segment in {request.language}: "{request.branch_content}"
        
        Generate 3 different continuations (each 15-30 words):
        1. Dramatic continuation
        2. Funny continuation  
        3. Suspenseful continuation
        
        Return as JSON with keys: dramatic, funny, suspenseful
        """
        
        print(f"Sending prompt to OpenAI: {prompt[:100]}...")
        
        response = await openai.ChatCompletion.acreate(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a creative storyteller helping continue collaborative stories in Indian languages."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.8
        )
        
        print(f"OpenAI response received: {response}")
        
        suggestions = json.loads(response.choices[0].message.content)
        print(f"Parsed suggestions: {suggestions}")
        
        return suggestions
        
    except Exception as e:
        print(f"AI suggestion error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI suggestion failed: {str(e)}")

@app.post("/ai/generate-image")
async def generate_story_image(prompt: str):
    try:
        # Use Replicate for Stable Diffusion
        output = replicate.run(
            "stability-ai/stable-diffusion:ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4",
            input={
                "prompt": f"Indian storytelling style, {prompt}, vibrant colors, traditional art",
                "width": 512,
                "height": 512,
                "num_outputs": 1,
            }
        )
        
        return {"image_url": output[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")

# Voting endpoints
@app.post("/vote")
async def vote_for_branch(vote: VoteRequest):
    try:
        # Check if user already voted
        existing_vote = supabase.table("votes").select("*").eq("user_id", vote.user_id).eq("branch_id", vote.branch_id).execute()
        
        if existing_vote.data:
            raise HTTPException(status_code=400, detail="User has already voted for this branch")
        
        # Add vote
        vote_data = {
            "id": str(uuid.uuid4()),
            "user_id": vote.user_id,
            "branch_id": vote.branch_id
        }
        
        supabase.table("votes").insert(vote_data).execute()
        
        # Update branch vote count
        branch_response = supabase.table("branches").select("votes").eq("id", vote.branch_id).execute()
        if branch_response.data:
            current_votes = branch_response.data[0]["votes"]
            supabase.table("branches").update({"votes": current_votes + 1}).eq("id", vote.branch_id).execute()
        
        return {"message": "Vote recorded successfully"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voting failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
