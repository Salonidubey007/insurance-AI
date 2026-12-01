"""Builds a downloadable PDF from the existing profile and recommendation response."""

from datetime import datetime, timezone
from html import escape
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.services.coverage_gap import CoverageGapService
from app.services.dependency_score import DependencyScoreService
from app.services.scoring.insurance_health_score import InsuranceHealthScoreService


class InsuranceDnaReportService:
    VERSION = 1

    @classmethod
    def build_metadata(
        cls,
        profile: dict[str, Any],
        recommendation: Any,
        version: int,
    ) -> dict[str, Any]:
        generated_at = recommendation.generated_at or datetime.now(timezone.utc)
        health_score = InsuranceHealthScoreService.assess(
            profile,
            recommendation.hlv_breakdown,
            CoverageGapService.health_cover_target(profile),
            life_coverage_gap=recommendation.existing_life_gap,
            health_coverage_gap=recommendation.existing_health_gap,
        )
        return {
            "version": version,
            "generated_at": generated_at.isoformat(),
            "profile_summary": {
                "full_name": profile.get("full_name"),
                "age": profile.get("age"),
                "user_type": profile.get("user_type"),
                "dependents": DependencyScoreService.total_dependents(profile),
            },
            "hlv_analysis": {
                "required_hlv": recommendation.required_hlv,
                "net_hlv": recommendation.hlv,
                "breakdown": recommendation.hlv_breakdown,
            },
            "coverage_gaps": {
                "life": recommendation.existing_life_gap,
                "health": recommendation.existing_health_gap,
            },
            "insurance_health": health_score,
            "inflation_assumptions": recommendation.inflation_assumptions,
            "risk_flags": recommendation.profile_risk.get("top_risks", []),
            "recommendations": [
                {
                    "policy_id": item.policy_id,
                    "policy_name": item.policy_name,
                    "provider": item.provider,
                    "category": item.category,
                    "premium": item.premium,
                    "coverage": item.coverage,
                    "recommendation_confidence": item.recommendation_confidence,
                    "confidence_label": item.recommendation_confidence_label,
                }
                for item in recommendation.recommendations[:5]
            ],
        }

    @classmethod
    def generate_pdf(
        cls,
        profile: dict[str, Any],
        recommendation: Any,
        metadata: dict[str, Any],
    ) -> bytes:
        buffer = BytesIO()
        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=16 * mm,
            bottomMargin=16 * mm,
            title="Insurance DNA Report",
            author="InsureAI",
        )
        styles = getSampleStyleSheet()
        styles.add(ParagraphStyle(
            name="DnaTitle",
            parent=styles["Title"],
            alignment=TA_LEFT,
            textColor=colors.HexColor("#17324d"),
        ))
        body = styles["BodyText"]
        story = [
            Paragraph("Insurance DNA Report", styles["DnaTitle"]),
            Paragraph(
                f"Version {metadata['version']} | Generated "
                f"{escape(str(metadata['generated_at']))}",
                styles["Normal"],
            ),
            Spacer(1, 8),
        ]

        cls._section(story, "Profile Summary", [
            ("Name", profile.get("full_name") or "Not provided"),
            ("Age", profile.get("age") or "Not provided"),
            ("Customer type", profile.get("user_type") or "Not provided"),
            ("Dependents", metadata["profile_summary"].get("dependents") or 0),
        ], styles)
        cls._section(story, "Insurance Health Summary", [
            ("Overall readiness score", cls._score(metadata["insurance_health"]["overall_score"])),
            ("Life protection score", cls._score(metadata["insurance_health"]["life_protection_score"])),
            ("Health protection score", cls._score(metadata["insurance_health"]["health_protection_score"])),
            ("Emergency fund score", cls._score(metadata["insurance_health"]["emergency_fund_score"])),
            ("Retirement score", cls._score(metadata["insurance_health"]["retirement_score"])),
            ("Required HLV", cls._money(recommendation.required_hlv)),
            ("Existing life cover gap", cls._money(recommendation.existing_life_gap)),
            ("Existing health cover gap", cls._money(recommendation.existing_health_gap)),
            ("Estimated annual insurance budget", cls._money(recommendation.insurance_budget)),
        ], styles)
        cls._section(story, "HLV Analysis", [
            (key.replace("_", " ").title(), cls._money(value))
            for key, value in recommendation.hlv_breakdown.items()
            if isinstance(value, (int, float))
        ], styles)
        cls._section(story, "Coverage Gap Analysis", [
            ("Life cover gap", cls._money(recommendation.existing_life_gap)),
            ("Health cover gap", cls._money(recommendation.existing_health_gap)),
        ], styles)
        cls._section(story, "Inflation Assumptions", [
            (key.replace("_", " ").title(), f"{float(value):.1%}")
            for key, value in recommendation.inflation_assumptions.items()
        ], styles)

        story.append(Paragraph("Top Recommendations", styles["Heading2"]))
        if recommendation.recommendations:
            rows = [["Policy", "Provider", "Coverage", "Annual premium", "Confidence"]]
            for item in recommendation.recommendations[:5]:
                rows.append([
                    cls._plain(item.policy_name),
                    cls._plain(item.provider),
                    cls._money(item.coverage),
                    cls._money(item.premium),
                    (
                        f"{item.recommendation_confidence:.0%}"
                        if item.recommendation_confidence is not None else "Unavailable"
                    ),
                ])
            table = Table(rows, repeatRows=1, hAlign="LEFT")
            table.setStyle(cls._table_style())
            story.extend([table, Spacer(1, 8)])
        else:
            story.append(Paragraph("No matching policies were found in the current catalogue.", body))

        risk_flags = recommendation.profile_risk.get("top_risks", [])
        cls._section(story, "Risk Flags", [
            (item.get("factor", "Risk"), f"Score {item.get('score', 'N/A')}")
            for item in risk_flags
        ] or [("Profile risk", "No elevated risk flags reported")], styles)
        actions = cls._action_plan(recommendation)
        story.append(Paragraph("Action Plan", styles["Heading2"]))
        for action in actions:
            story.append(Paragraph(f"&bull; {escape(action)}", body))
        story.append(Spacer(1, 8))
        cls._section(story, "Recommendation Confidence", [
            (item.policy_name, (
                f"{item.recommendation_confidence:.0%} "
                f"({item.recommendation_confidence_label})"
                if item.recommendation_confidence is not None else "Unavailable"
            ))
            for item in recommendation.recommendations[:5]
        ] or [("Confidence", "No recommendations available")], styles)
        story.append(Paragraph(
            "This report is informational, based on the profile and local demo catalogue "
            "available at generation time. It is not an insurer quote, underwriting "
            "decision, or financial advice. Confirm policy terms with the insurer.",
            styles["Italic"],
        ))
        document.build(story)
        return buffer.getvalue()

    @staticmethod
    def _plain(value: Any) -> str:
        return escape(str(value if value not in (None, "") else "Not provided"))

    @staticmethod
    def _money(value: Any) -> str:
        if value is None:
            return "Not available"
        return f"INR {float(value):,.0f}"

    @staticmethod
    def _score(value: Any) -> str:
        return "Not available" if value is None else f"{float(value):.1f} / 100"

    @classmethod
    def _section(
        cls,
        story: list[Any],
        title: str,
        rows: list[tuple[str, Any]],
        styles: Any,
    ) -> None:
        story.append(Paragraph(title, styles["Heading2"]))
        data = [[cls._plain(label), cls._plain(value)] for label, value in rows]
        if data:
            table = Table(data, colWidths=[65 * mm, 105 * mm], hAlign="LEFT")
            table.setStyle(cls._table_style(header=False))
            story.extend([table, Spacer(1, 8)])
        else:
            story.append(Paragraph("No data available.", styles["BodyText"]))

    @staticmethod
    def _table_style(header: bool = True) -> TableStyle:
        commands = [
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#d5dee7")),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]
        if header:
            commands.extend([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eaf1f7")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ])
        return TableStyle(commands)

    @staticmethod
    def _action_plan(recommendation: Any) -> list[str]:
        actions = []
        if recommendation.existing_life_gap and recommendation.existing_life_gap > 0:
            actions.append("Review the life-cover shortfall with a licensed adviser.")
        if recommendation.existing_health_gap and recommendation.existing_health_gap > 0:
            actions.append("Compare health-cover limits and exclusions against your household needs.")
        if recommendation.profile_risk.get("top_risks"):
            actions.append("Discuss the listed profile risk flags and relevant disclosures with the insurer.")
        if not recommendation.recommendations:
            actions.append("Complete your profile and review current products with an insurer.")
        if not actions:
            actions.append("Review current policy wording, exclusions, and renewal terms before making changes.")
        return actions
