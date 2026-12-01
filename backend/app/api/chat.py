import uuid

from fastapi import APIRouter, Depends

from app import csv_store
from app.api.deps import get_current_active_user
from app.recommender import recommend
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.goal_classification import GoalClassificationService

router = APIRouter(prefix="/api/chat", tags=["Advisor"])

GENERIC_TIPS = {
    "claim": {
        "en": "For a claim, follow the process and deadlines in your policy documents. Contact the insurer promptly and keep copies of forms, bills, and supporting records.",
        "hi": "दावा करने के लिए अपनी पॉलिसी में दी गई प्रक्रिया और समय-सीमा देखें। बीमाकर्ता से शीघ्र संपर्क करें और फ़ॉर्म, बिल तथा सहायक रिकॉर्ड की प्रतियाँ रखें।",
    },
    "document": {
        "en": "Required documents vary by product and insurer. Check the current application or claim checklist and provide only the requested records.",
        "hi": "आवश्यक दस्तावेज़ उत्पाद और बीमाकर्ता के अनुसार बदलते हैं। वर्तमान आवेदन या दावा चेकलिस्ट देखें और केवल माँगे गए रिकॉर्ड दें।",
    },
    "premium": {
        "en": "Premiums depend on the insured risk, coverage, and policy terms. Compare the full benefits, limits, exclusions, and payment obligations before choosing.",
        "hi": "प्रीमियम बीमित जोखिम, कवरेज और पॉलिसी शर्तों पर निर्भर करता है। चुनने से पहले लाभ, सीमाएँ, अपवाद और भुगतान दायित्वों की तुलना करें।",
    },
    "csr": {
        "en": "A claim settlement ratio is one historical insurer-level measure. Review its reporting period and methodology, and consider policy terms and service data as well.",
        "hi": "दावा निपटान अनुपात बीमाकर्ता के पिछले प्रदर्शन का एक माप है। इसकी रिपोर्टिंग अवधि और पद्धति देखें तथा पॉलिसी शर्तों और सेवा जानकारी पर भी विचार करें।",
    },
}

_CATEGORY_HI = {
    "Life Insurance": "जीवन बीमा",
    "Health Insurance": "स्वास्थ्य बीमा",
    "Motor Insurance": "मोटर बीमा",
    "Travel Insurance": "यात्रा बीमा",
    "Property Insurance": "संपत्ति बीमा",
    "Corporate Insurance": "कॉर्पोरेट बीमा",
    "SME Insurance": "लघु एवं मध्यम उद्यम बीमा",
}


def _generic_tip(message: str, language: str) -> str | None:
    normalized = message.casefold()
    for key, translations in GENERIC_TIPS.items():
        if key in normalized:
            return translations[language]
    return None


@router.post("", response_model=ChatResponse)
async def chat_with_advisor(
    request: ChatRequest,
    current_user: dict = Depends(get_current_active_user),
):
    language = request.language
    tip = _generic_tip(request.message, language)
    if tip:
        return ChatResponse(
            response=tip,
            recommended_policies=[],
            conversation_id=request.conversation_id or str(uuid.uuid4()),
        )

    classification = GoalClassificationService().classify(
        request.message, current_user
    )
    if classification.category is None:
        response = (
            "Describe the protection need you want to explore, such as family, health, vehicle, travel, or business protection."
            if language == "en"
            else "जिस सुरक्षा आवश्यकता पर आप विचार करना चाहते हैं, उसका वर्णन करें—जैसे परिवार, स्वास्थ्य, वाहन, यात्रा या व्यवसाय सुरक्षा।"
        )
        return ChatResponse(
            response=response,
            recommended_policies=[],
            conversation_id=request.conversation_id or str(uuid.uuid4()),
        )

    user_for_ranking = {**current_user, "insurance_goals": request.message}
    policies = csv_store.list_policies()
    recommendations = recommend(user_for_ranking, policies, top_k=3)
    category = (
        _CATEGORY_HI.get(classification.category, classification.category)
        if language == "hi"
        else classification.category
    )
    if recommendations:
        response = (
            f"Eligible {category} policies are ranked using your profile and the published policy data."
            if language == "en"
            else f"पात्र {category} पॉलिसियों को आपकी प्रोफ़ाइल और उपलब्ध पॉलिसी डेटा के आधार पर क्रमबद्ध किया गया है।"
        )
    else:
        response = (
            f"No eligible {category} policies are currently available in the catalog."
            if language == "en"
            else f"कैटलॉग में अभी कोई पात्र {category} पॉलिसी उपलब्ध नहीं है।"
        )

    return ChatResponse(
        response=response,
        recommended_policies=recommendations,
        conversation_id=request.conversation_id or str(uuid.uuid4()),
    )


@router.post("/copilot")
async def ask_insurance_copilot(
    request: ChatRequest,
    current_user: dict = Depends(get_current_active_user),
):
    from app.services.copilot import InsuranceCopilotService
    policies = csv_store.list_policies()
    recommendations = recommend(current_user, policies, top_k=5)
    return InsuranceCopilotService.answer(
        user=current_user,
        recommendations=recommendations,
        query=request.message,
    )

