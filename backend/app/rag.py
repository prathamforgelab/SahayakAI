from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

BASE = Path(__file__).resolve().parents[2] / "knowledge_base"

DOCUMENTS = [
    {
        "id": "procurement-demo",
        "title": "Procurement SOP — DEMO",
        "department": "Procurement",
        "section": "4.2",
        "page": 4,
        "status": "DEMO / SAMPLE",
        "text": (
            "For a procurement request, the employee should first select the procurement type "
            "and enter the estimated value. The employee should then review the required supporting "
            "document before proceeding to the next step. This is fictional demo content."
        ),
    },
    {
        "id": "finance-demo",
        "title": "Finance Approval Guide — DEMO",
        "department": "Finance",
        "section": "3.1",
        "page": 3,
        "status": "DEMO / SAMPLE",
        "text": (
            "A finance request in this demo requires the employee to select the request category, "
            "enter the amount, and review the approval path before submission. This is fictional demo content."
        ),
    },
    {
        "id": "hr-demo",
        "title": "HR Procedure Guide — DEMO",
        "department": "HR",
        "section": "2.4",
        "page": 2,
        "status": "DEMO / SAMPLE",
        "text": (
            "For a leave request in this demo, the employee selects leave type, enters dates, "
            "adds a reason and reviews the request before sending it to the designated officer. "
            "This is fictional demo content."
        ),
    },
    {
        "id": "admin-demo",
        "title": "Administrative Process Guide — DEMO",
        "department": "Administration",
        "section": "1.3",
        "page": 1,
        "status": "DEMO / SAMPLE",
        "text": (
            "Administrative requests in this demo begin by selecting the request category and "
            "providing the required details. The employee should review the request before escalation. "
            "This is fictional demo content."
        ),
    },
]

vectorizer = TfidfVectorizer(stop_words="english")
matrix = vectorizer.fit_transform([d["text"] for d in DOCUMENTS])

def retrieve(query: str, department: str | None = None, k: int = 2):
    scores = cosine_similarity(vectorizer.transform([query]), matrix)[0]
    ranked = sorted(enumerate(scores), key=lambda x: x[1], reverse=True)
    results = []
    for idx, score in ranked:
        doc = DOCUMENTS[idx]
        if department and department != "All" and doc["department"] != department:
            continue
        if score < 0.06:
            continue
        results.append({**doc, "score": round(float(score), 3)})
        if len(results) >= k:
            break
    return results
