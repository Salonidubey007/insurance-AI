import pytest

from app import csv_store


def _create_policy(name: str, **overrides):
    return csv_store.add_policy({
        "policy_name": name,
        "provider": "Provider",
        "category": "Life Insurance",
        "subcategory": "Term Life",
        "premium": 12000,
        "coverage": 1_000_000,
        "claim_settlement_ratio": 0,
        "network_hospitals": None,
        "waiting_period_days": None,
        "copay_percentage": None,
        "room_rent_limit_percentage": None,
        "restoration_benefit": None,
        "no_claim_bonus": None,
        "customer_service_score": None,
        "premium_paying_term_years": 10,
        "policy_term_years": 20,
        "benefits": "Death benefit",
        "description": "Catalog description",
        **overrides,
    })


@pytest.mark.asyncio
async def test_comparison_returns_complete_fields_and_preserves_zero_csr(client, test_user):
    first = _create_policy(
        "Term Plan A",
        restoration_benefit=False,
        no_claim_bonus=True,
        policy_definition="Term life protection",
        covered_conditions="Heart disease;Cancer",
        family_coverage=True,
        min_entry_age=18,
        max_entry_age=65,
    )
    second = _create_policy(
        "Term Plan B",
        premium=15000,
        coverage=2_000_000,
        claim_settlement_ratio=99.5,
        network_hospitals=4500,
        waiting_period_days=30,
        copay_percentage=20,
        room_rent_limit_percentage=100,
        restoration_benefit=True,
        customer_service_score=4.5,
    )

    response = await client.post(
        "/api/compare",
        json={"policy_ids": [first["id"], second["id"]]},
        headers=test_user["headers"],
    )
    assert response.status_code == 200
    result = response.json()
    by_id = {item["id"]: item for item in result["policies"]}
    assert by_id[first["id"]]["claim_settlement_ratio"] == 0
    assert by_id[first["id"]]["waiting_period_days"] is None
    assert by_id[first["id"]]["restoration_benefit"] is False
    assert by_id[first["id"]]["policy_definition"] == "Term life protection"
    assert by_id[first["id"]]["covered_conditions"] == "Heart disease;Cancer"
    assert by_id[first["id"]]["family_coverage"] is True
    assert by_id[first["id"]]["min_entry_age"] == 18
    assert by_id[first["id"]]["max_entry_age"] == 65
    assert by_id[second["id"]]["network_hospitals"] == 4500
    assert by_id[second["id"]]["copay_percentage"] == 20
    assert by_id[second["id"]]["best_csr"] is True


@pytest.mark.asyncio
async def test_comparison_rejects_duplicate_and_cross_category_policies(client, test_user):
    life = _create_policy("Life Plan")
    motor = csv_store.add_policy({
        "policy_name": "Motor Plan",
        "provider": "Provider",
        "category": "Motor Insurance",
        "premium": 8000,
        "coverage": 500_000,
    })

    duplicate = await client.post(
        "/api/compare",
        json={"policy_ids": [life["id"], life["id"]]},
        headers=test_user["headers"],
    )
    mixed = await client.post(
        "/api/compare",
        json={"policy_ids": [life["id"], motor["id"]]},
        headers=test_user["headers"],
    )
    assert duplicate.status_code == 422
    assert mixed.status_code == 422
