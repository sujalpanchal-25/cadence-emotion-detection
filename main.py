from tensorflow.keras.models  import load_model
from tensorflow.keras.preprocessing.text import Tokenizer
from tensorflow.keras.preprocessing.sequence import pad_sequences
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI,HTTPException
from contextlib import asynccontextmanager
from pydantic import BaseModel,Field
import pickle
import numpy as np  
import re

model_path = "Artifacts/BIGRU_model.keras"
tokenizer_path = "Artifacts/tokenizer.pickle"
Max_sequence_length = 50

emotions_label = ['sadness', 'joy', 'love', 'anger', 'fear', 'surprise']

emotions_label_emoji = {
    'sadness': '😢',
    'joy': '😃',
    'love': '💘',
    'anger': '😡',
    'fear': '😨',
    'surprise': '😲'
}

dl_model = {}

@asynccontextmanager
async def lifespan(app : FastAPI):
    dl_model["BIGRU"] = load_model(model_path)
    with open(tokenizer_path, 'rb') as file:
        dl_model["tokenizer"] = pickle.load(file)

    yield
    dl_model.clear()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True 
)
 
def preprocess(text : str) -> str:
    text = text.lower()
    text = re.sub(r"'","",text)
    text = re.sub(r"[^a-z0-9\s]"," ",text)
    text = re.sub(r"\s+"," ",text).strip()
    return text

class Textinput(BaseModel):
    text : str = Field(
        ...,
        min_length=1,
        max_length=10000,
        description="The Sentence to analyze",
        json_schema_extra={"example":"I love coding and developing models"}
        )
     
class PredictionResponse(BaseModel):
    text                    : str
    predicted_emotion       : str 
    confidence              : float
    all_probability         : dict[str,float] 

class HealthResponse(BaseModel):
    status              : str
    model_loaded        : bool


@app.get("/")
def home():
    return FileResponse("static/index.html")

@app.get('/health',response_model=HealthResponse)
def health_check():
    return HealthResponse(status="Server is Running",model_loaded=bool(dl_model))    
    
@app.post('/predict',response_model=PredictionResponse)
def predict(text_input : Textinput):
    BIGRU_model = dl_model.get('BIGRU')
    tokenizer_model = dl_model.get('tokenizer')
    if BIGRU_model is None or tokenizer_model is None:
        raise HTTPException(status_code=503,detail="Model is not Loaded yet. please Try again later")
    
    clean_text = preprocess(text_input.text)
    
    if not clean_text:
        raise HTTPException(
            status_code=422,
            detail="Please provide meaningful text for emotion analysis."
        )
        
    tokenize_text = tokenizer_model.texts_to_sequences([clean_text])
    padded_sequence = pad_sequences(
        tokenize_text, 
        maxlen = Max_sequence_length,
        padding = "post",
        truncating = "post"
    )
    
    Probabilities = BIGRU_model.predict(padded_sequence)[0]
    top_emotion_index = int(np.argmax(Probabilities))
    all_Probabilities = {
        label : float(prob) for prob , label in zip(Probabilities,emotions_label)
    } 
    
    return PredictionResponse(
        text = text_input.text,
        predicted_emotion= emotions_label[top_emotion_index],
        confidence= Probabilities[top_emotion_index],
        all_probability= all_Probabilities
    )

app.mount('/static', StaticFiles(directory="static"), name="static")