from fastapi import APIRouter, Depends
from fastapi.responses import Response

from app import csv_store
from app.api.deps import get_current_active_user
from app.api.recommendations import get_recommendations
from app.schemas.recommendation import RecommendationRequest
from app.services.reports.dna_report_service import InsuranceDnaReportService


router = APIRouter(prefix="/api/reports", tags=["Insurance Reports"])


@router.get("/insurance-dna")
async def download_insurance_dna_report(
    current_user: dict = Depends(get_current_active_user),
):
    recommendation = await get_recommendations(
        RecommendationRequest(top_k=5),
        current_user,
    )
    with csv_store.LOCK:
        previous_reports = csv_store.list_dna_reports(int(current_user["id"]))
        version = max(
            (int(report.get("version") or 0) for report in previous_reports),
            default=0,
        ) + 1
        metadata = InsuranceDnaReportService.build_metadata(
            current_user,
            recommendation,
            version,
        )
        pdf = InsuranceDnaReportService.generate_pdf(
            current_user,
            recommendation,
            metadata,
        )
        csv_store.add_dna_report(int(current_user["id"]), metadata)
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="insurance-dna-{current_user["id"]}-v{version}.pdf"'
            ),
            "X-Report-Version": str(version),
        },
    )
