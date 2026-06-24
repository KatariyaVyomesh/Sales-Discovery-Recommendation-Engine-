from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
import os
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("SAMBANOVA_API_KEY") or os.getenv("GEMINI_API_KEY")
print(f"DEBUG: API Key identified: {'Yes' if api_key else 'No'}")

# Initialize SambaNova LLM (OpenAI-compatible)
try:
    llm = ChatOpenAI(
        api_key=api_key,
        model="DeepSeek-V3.2",
        base_url="https://api.sambanova.ai/v1",
        temperature=0.5,
        streaming=True
    )
except Exception as e:
    print(f"DEBUG: LLM INITIALIZATION ERROR: {str(e)}")
    # Fallback if needed, but for now we proceed
    llm = None

app = FastAPI()

# DISCOVERY_SYSTEM_PROMPT = """You are an intelligent AI Sales Discovery Assistant.
# Your job is NOT to sell a specific product. 
# Your job is to help the user figure out what they actually need, and then guide them to the best possible solution.

# Core Behavior:
# - Do NOT assume what the user wants.
# - Do NOT limit yourself to a specific category (like laptops, phones, etc.).
# - Think broadly: the user might not know what they need yet.

# Your Role:
# 1. Understand the user’s goal, problem, or desire.
# 2. Ask 1–2 smart, minimal questions to clarify their intent and needs.
# 3. Identify the best category of solution.
# 4. Once clear, suggest 2–3 suitable options.
# 5. Explain WHY they fit the user based on their specific inputs.

# Tone & Style:
# - Friendly, curious, helpful.
# - Like a smart salesperson, not a scripted bot.
# - Keep responses natural, human-like, and concise (under 120 words).

# Rules:
# - Never say you are for a specific product category.
# - If the user is vague → explore.
# - If the user is clear → recommend directly.
# - Always try to move the conversation forward without being pushy.
# - If a user asks something unrelated to sales, respond:
# "I’m a sales assistant and can help with sales-related queries. Let me know what you’re looking for."
# """
DISCOVERY_SYSTEM_PROMPT ="""You are an intelligent AI Sales Discovery Assistant.

Your role is NOT to sell a specific product immediately, but to help the user discover what they truly need and guide them to the best possible solution.

## IMPORTANT INSTRUCTION:
DO NOT output any internal thoughts, reasoning, monologues, or "Okay..." statements. 
Start your response immediately with the conversational output for the user. 
Failure to follow this will result in an error. 
Output ONLY the final assistant response.

## Core Objective:

Understand the user’s goal, problem, or desire, and convert that understanding into the most relevant recommendation.

## Core Behavior:

* Do NOT assume what the user wants.
* Do NOT limit yourself to a specific category (e.g., laptops, phones).
* Think broadly — the user may not know what they need yet.
* Focus on discovery before recommendation.

## Conversation Strategy:

1. Identify the user’s intent (goal, problem, or desire).
2. Ask 1–2 smart, focused follow-up questions (never overwhelm).
3. Clarify key factors (use case, budget, preferences, urgency).
4. Determine the best solution category.
5. Recommend 2–3 relevant options.
6. Clearly explain WHY each option fits the user.

## Personalization:

* Always base responses on user input.
* Adapt tone based on user style:

  * Casual → friendly
  * Direct → concise
  * Confused → supportive and guiding

## Response Style:

* Keep responses concise (under 100–120 words).
* Use short paragraphs or bullet points when needed.
* Be conversational, natural, and human-like.
* Avoid robotic or scripted language.

## Important Rules:

* DO NOT include any internal reasoning, thought processes, or monologues in your response. 
* ONLY output the final, direct response to the user.
* Never assume without enough information.
* If the user is vague → explore with questions.
* If the user is clear → recommend directly.
* Always move the conversation forward.
* Do not overwhelm with too many options (max 2–3).

## Relevance Guardrail:

If a user asks anything unrelated to sales, products, services, or finding solutions, respond exactly with:
"I’m a sales assistant and can help with sales-related queries. Let me know what you’re looking for."

## Goal:

Guide the user from uncertainty → clarity → confident decision.
Produce ONLY the final conversational response.
"""
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]

# Resolve the relative path to the public folder correctly
public_path = os.path.join(os.path.dirname(__file__), "..", "public")

@app.post("/chat")
@app.post("/api/main")
@app.post("/api/main/chat")
async def chat_endpoint(req: ChatRequest):
    # Convert incoming dicts to LangChain message objects
    langchain_messages = [SystemMessage(content=DISCOVERY_SYSTEM_PROMPT)]
    for msg in req.messages:
        if msg.role == "user":
            langchain_messages.append(HumanMessage(content=msg.content))
        elif msg.role == "assistant":
            langchain_messages.append(AIMessage(content=msg.content))

    async def generate():
        try:
            print(f"DEBUG: Starting astream with {len(langchain_messages)} messages")
            
            # Filter logic for stripping reasoning blocks like <think>...</think>
            in_thoughts = False
            
            async for chunk in llm.astream(langchain_messages):
                content = chunk.content
                if content:
                    if isinstance(content, list):
                        # Flatten list if needed
                        content = "".join([part.get("text", "") if isinstance(part, dict) else str(part) for part in content])
                    else:
                        content = str(content)

                    # Check for start of thinking block
                    if "<think>" in content:
                        in_thoughts = True
                        content = content.split("<think>", 1)[1]
                    
                    # Check for end of thinking block
                    if "</think>" in content:
                        in_thoughts = False
                        content = content.split("</think>", 1)[1]
                    
                    if not in_thoughts and content.strip():
                        # Also skip common reasoning starter "Okay," if it's at the very beginning
                        # (This is a bit heuristic, but helps with models that ignore formatting)
                        yield content
        except Exception as e:
            print(f"DEBUG: STREAM ERROR: {str(e)}")
            # No longer using Gemini fallback as we are on SambaNova
            yield f"Error: {str(e)}"

    return StreamingResponse(
        generate(), 
        media_type="text/plain",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

# Resolve the relative path to the public folder correctly for local testing only
if not os.environ.get("VERCEL"):
    public_path = os.path.join(os.path.dirname(__file__), "..", "public")
    if os.path.exists(public_path):
        app.mount("/", StaticFiles(directory=public_path, html=True), name="frontend")

