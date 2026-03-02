from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime
from typing import Optional, List
import os

app = FastAPI(title="MyHeart Laboratory Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

MONGO_URI = os.getenv("MONGO_URI", "mongodb://admin:password@mongodb:27017/")
client = MongoClient(MONGO_URI)
db = client["lab_db"]
col = db["lab_reports"]

class ReportIn(BaseModel):
    patient_id: int
    patient_name: Optional[str] = None
    doctor_name: str
    test_type: str
    test_name: str
    results: dict
    unit: Optional[str] = None
    reference_range: Optional[str] = None
    status: Optional[str] = "pending"
    priority: Optional[str] = "normal"
    notes: Optional[str] = None

class ReportUpdate(BaseModel):
    results: Optional[dict] = None
    status: Optional[str] = None
    notes: Optional[str] = None

def s(r):
    r["_id"] = str(r["_id"])
    return r

@app.get("/health")
def health(): return {"status": "ok", "service": "laboratory-service"}

@app.get("/reports")
def all_reports(status: Optional[str] = None):
    q = {}
    if status: q["status"] = status
    return [s(r) for r in col.find(q).sort("created_at", -1)]

@app.get("/reports/stats/summary")
def stats():
    total = col.count_documents({})
    pending = col.count_documents({"status": "pending"})
    ready = col.count_documents({"status": "ready"})
    return {"total": total, "pending": pending, "ready": ready, "reviewed": total - pending - ready}

@app.get("/reports/patient/{pid}")
def by_patient(pid: int):
    return [s(r) for r in col.find({"patient_id": pid}).sort("created_at", -1)]

@app.get("/reports/{rid}")
def get_report(rid: str):
    try: r = col.find_one({"_id": ObjectId(rid)})
    except: raise HTTPException(400, "ID invalide")
    if not r: raise HTTPException(404, "Rapport introuvable")
    return s(r)

@app.post("/reports", status_code=201)
def create(report: ReportIn):
    doc = report.model_dump()
    doc["created_at"] = datetime.utcnow().isoformat()
    res = col.insert_one(doc)
    doc["_id"] = str(res.inserted_id)
    return doc

@app.put("/reports/{rid}")
def update(rid: str, upd: ReportUpdate):
    data = {k: v for k, v in upd.model_dump().items() if v is not None}
    if not data: raise HTTPException(400, "Aucune donnée")
    try: r = col.find_one_and_update({"_id": ObjectId(rid)}, {"$set": data}, return_document=True)
    except: raise HTTPException(400, "ID invalide")
    if not r: raise HTTPException(404, "Introuvable")
    return s(r)

@app.delete("/reports/{rid}")
def delete(rid: str):
    try: col.delete_one({"_id": ObjectId(rid)})
    except: raise HTTPException(400, "ID invalide")
    return {"message": "Supprimé"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=3004)
