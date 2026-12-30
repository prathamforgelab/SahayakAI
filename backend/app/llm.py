"""
Optional LLM adapter.

The prototype deliberately falls back to grounded deterministic responses when no
API key is configured. A real provider can be connected here without changing
the frontend contract.
"""
import os

def configured():
    return bool(os.getenv("OPENAI_API_KEY"))
