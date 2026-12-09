from app.services.jobs import final_status


def test_job_outcomes():
    assert final_status(["SIMULATED", "SKIPPED"]) == "COMPLETED"
    assert final_status(["SUBMITTED", "UNKNOWN"]) == "NEEDS_REVIEW"
    assert final_status(["PENDING"]) == "NEEDS_REVIEW"
    assert final_status([]) == "NEEDS_REVIEW"
