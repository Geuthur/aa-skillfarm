"""
Seed and verify Skillfarm data across the Alliance Auth 5 -> 6 database upgrade.

Usage (from the repository root, DJANGO_SETTINGS_MODULE must be set):
    python .github/scripts/aa6_migration_check.py seed <snapshot.json>
    python .github/scripts/aa6_migration_check.py verify <snapshot.json>

``seed`` runs under Alliance Auth 5 after ``migrate``: it creates test data and
writes a snapshot of it. ``verify`` runs under Alliance Auth 6 after ``migrate``
and compares the data in the database against that snapshot. Records are keyed
by EVE IDs (character_id, type id), not by database IDs, because Alliance Auth 6
switches the primary key of EveCharacter to the EVE character ID.
"""

# Standard Library
import datetime as dt
import json
import os
import sys
from decimal import Decimal

# The repository root holds the testauth settings package
sys.path.insert(0, os.getcwd())

# Django
import django  # noqa: E402

django.setup()

# Django
from django.utils import timezone  # noqa: E402

# AA Skillfarm
from skillfarm.models.prices import EveTypePrice  # noqa: E402
from skillfarm.models.skillfarmaudit import (  # noqa: E402
    CharacterSkill,
    CharacterSkillqueueEntry,
    CharacterUpdateStatus,
    SkillFarmAudit,
    SkillFarmSetup,
)

CHARACTERS = [
    # (character_id, character_name)
    (90000001, "Migration Pilot One"),
    (90000002, "Migration Pilot Two"),
]


def snapshot() -> dict:
    """Return the Skillfarm data in the database, keyed by EVE IDs."""
    audits = []
    for audit in SkillFarmAudit.objects.select_related(
        "character", "extraction_acknowledged_by"
    ).order_by("character__character_id"):
        setup = SkillFarmSetup.objects.filter(character=audit).first()
        audits.append(
            {
                "character_id": audit.character.character_id,
                "character_name": audit.character.character_name,
                "name": audit.name,
                "active": audit.active,
                "notification": audit.notification,
                "total_sp": audit.total_sp,
                "extraction_acknowledged_by": (
                    audit.extraction_acknowledged_by.username
                    if audit.extraction_acknowledged_by
                    else None
                ),
                "skillset": setup.skillset if setup else None,
                "skills": sorted(
                    CharacterSkill.objects.filter(character=audit).values_list(
                        "eve_type_id",
                        "active_skill_level",
                        "skillpoints_in_skill",
                        "trained_skill_level",
                    )
                ),
                "skillqueue": sorted(
                    CharacterSkillqueueEntry.objects.filter(
                        character=audit
                    ).values_list("queue_position", "eve_type_id", "finished_level")
                ),
                "update_status": sorted(
                    CharacterUpdateStatus.objects.filter(owner=audit).values_list(
                        "section", "is_success"
                    )
                ),
            }
        )
    prices = sorted(
        (type_id, str(buy), str(sell))
        for type_id, buy, sell in EveTypePrice.objects.values_list(
            "eve_type_id", "buy", "sell"
        )
    )
    # JSON round trip, so tuples and lists compare equal
    return json.loads(json.dumps({"audits": audits, "prices": prices}))


def seed(path: str) -> None:
    """Create test data under Alliance Auth 5 and write the snapshot."""
    # Alliance Auth (External Libs)
    from evesde_factory.allianceauth import EveCharacterFactory, UserFactory
    from evesde_factory.eve_sde import ItemTypeFactory

    now = timezone.now()
    skill_types = [ItemTypeFactory(id=type_id) for type_id in (3300, 3301, 3302)]
    acknowledging_user = UserFactory(username="migration_ack_user")

    for index, (character_id, character_name) in enumerate(CHARACTERS):
        character = EveCharacterFactory(
            character_id=character_id, character_name=character_name
        )
        audit = SkillFarmAudit.objects.create(
            name=character_name,
            character=character,
            notification=bool(index),
            total_sp=5_000_000 + index,
            extraction_acknowledged_by=acknowledging_user if index == 0 else None,
        )
        SkillFarmSetup.objects.create(
            name=character_name,
            character=audit,
            skillset={"skills": [skill_types[index].name]},
        )
        for level, eve_type in enumerate(skill_types, start=1):
            CharacterSkill.objects.create(
                name=eve_type.name,
                character=audit,
                eve_type=eve_type,
                active_skill_level=level,
                skillpoints_in_skill=level * 1000 + index,
                trained_skill_level=level,
            )
        for position, eve_type in enumerate(skill_types):
            CharacterSkillqueueEntry.objects.create(
                name=eve_type.name,
                character=audit,
                queue_position=position,
                eve_type=eve_type,
                finished_level=5,
                start_date=now,
                finish_date=now + dt.timedelta(days=position + 1),
            )
        for section in ("skills", "skillqueue"):
            CharacterUpdateStatus.objects.create(
                owner=audit, section=section, is_success=True, error_message=""
            )

    EveTypePrice.objects.create(
        name="Skill Extractor",
        eve_type=skill_types[0],
        buy=Decimal("1000000.00"),
        sell=Decimal("1200000.50"),
        updated_at=now,
    )

    data = snapshot()
    if len(data["audits"]) != len(CHARACTERS):
        sys.exit(f"Seed failed: expected {len(CHARACTERS)} audits, got {data}")
    with open(path, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=2)
    print(f"Seeded {len(CHARACTERS)} characters, snapshot written to {path}")


def verify(path: str) -> None:
    """Compare the data under Alliance Auth 6 with the snapshot."""
    with open(path, encoding="utf-8") as file:
        expected = json.load(file)
    actual = snapshot()
    if actual != expected:
        print("Expected:", json.dumps(expected, indent=2))
        print("Actual:", json.dumps(actual, indent=2))
        sys.exit("Data changed during the Alliance Auth 6 migration")

    # Alliance Auth 6 uses the EVE character ID as primary key of EveCharacter
    for character_id, _ in CHARACTERS:
        audit = SkillFarmAudit.objects.get(character__character_id=character_id)
        if audit.character.pk != character_id:
            sys.exit(
                f"EveCharacter {character_id} has pk {audit.character.pk}, "
                "expected the EVE character ID"
            )
    print(f"Verified {len(actual['audits'])} characters, all data preserved")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("seed", "verify"):
        sys.exit(__doc__)
    {"seed": seed, "verify": verify}[sys.argv[1]](sys.argv[2])
