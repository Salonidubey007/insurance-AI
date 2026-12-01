import pytest

from app import csv_store


POLICY = {
    "policy_name": "Reviewable Health Cover",
    "provider": "Example Provider",
    "category": "Health Insurance",
    "subcategory": "Individual Health",
    "premium": 12000,
    "coverage": 1000000,
    "benefits": "Hospitalization;Day care",
}


@pytest.mark.asyncio
async def test_company_admin_submission_requires_review_before_publication(client, test_user):
    company = csv_store.add_company({"name": "Review Company"})
    csv_store.update_user(
        test_user["user"]["id"],
        {"role": "company_admin", "company_id": company["id"]},
    )

    direct_write = await client.post(
        "/api/policies",
        json=POLICY,
        headers=test_user["headers"],
    )
    assert direct_write.status_code == 403

    submitted = await client.post(
        "/api/insurer/submissions",
        json=POLICY,
        headers=test_user["headers"],
    )
    assert submitted.status_code == 201
    assert submitted.json()["status"] == "pending"
    assert csv_store.list_policies_by_company(company["id"]) == []

    csv_store.update_user(test_user["user"]["id"], {"role": "superadmin"})
    reviewed = await client.patch(
        f"/api/insurer/submissions/{submitted.json()['id']}/review",
        json={"status": "approved", "review_notes": "Catalog data verified"},
        headers=test_user["headers"],
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["status"] == "approved"
    published = csv_store.get_policy(reviewed.json()["policy_id"])
    assert published is not None
    assert published["company_id"] == company["id"]


@pytest.mark.asyncio
async def test_admin_routes_reject_regular_users(client, test_user):
    users = await client.get("/api/admin/users", headers=test_user["headers"])
    upload = await client.post(
        "/api/admin/policies/upload",
        content="policy_name,provider,category,premium,coverage",
        headers={**test_user["headers"], "Content-Type": "text/csv"},
    )
    assert users.status_code == 403
    assert upload.status_code == 403


@pytest.mark.asyncio
async def test_admin_csv_upload_validates_and_imports_catalog_rows(client, test_user):
    csv_store.update_user(test_user["user"]["id"], {"role": "superadmin"})
    upload = await client.post(
        "/api/admin/policies/upload",
        content=(
            "policy_name,provider,category,subcategory,premium,coverage,benefits\n"
            "Imported Cover,Example Provider,Health Insurance,Individual Health,10000,500000,Hospitalization"
        ),
        headers={**test_user["headers"], "Content-Type": "text/csv"},
    )
    assert upload.status_code == 200
    assert upload.json()["imported_count"] == 1
    assert upload.json()["policies"][0]["policy_name"] == "Imported Cover"

    invalid = await client.post(
        "/api/admin/policies/upload",
        content="policy_name,provider,category,premium,coverage\nBad,Provider,Health,0,500000",
        headers={**test_user["headers"], "Content-Type": "text/csv"},
    )
    assert invalid.status_code == 422
