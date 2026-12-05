"""Skill search API endpoints: which visible characters have a skill."""

# Standard Library
from http import HTTPStatus

# Third Party
from ninja import NinjaAPI, Query

# Django
from django.core.handlers.wsgi import WSGIRequest

# AA Skillfarm
from skillfarm.api import schema
from skillfarm.helpers.eveonline import get_character_portrait_url
from skillfarm.models.skillfarmaudit import CharacterSkill, SkillFarmAudit

SEARCH_MIN_LENGTH = 3
SEARCH_MAX_SKILLS = 15


def _owner_name(character) -> str | None:
    """Name of the main character of the user who owns the character."""
    ownership = getattr(character, "character_ownership", None)
    if ownership is None:
        return None
    main = getattr(ownership.user.profile, "main_character", None)
    return main.character_name if main else None


def _serialize_character(skill: CharacterSkill) -> schema.SkillCharacterSchema:
    char = skill.character.character
    return schema.SkillCharacterSchema(
        character_id=char.character_id,
        character_name=char.character_name,
        corporation_name=char.corporation_name or "",
        corporation_ticker=char.corporation_ticker or "",
        portrait_url=get_character_portrait_url(char.character_id, size=64),
        owner_name=_owner_name(char),
        active_level=skill.active_skill_level,
        trained_level=skill.trained_skill_level,
        skillpoints=skill.skillpoints_in_skill,
    )


def search_skills(
    user, query: str, only_own: bool = True
) -> schema.SkillSearchResponse:
    """Skills of the active characters whose name contains `query`.

    `only_own` limits the search to the user's own characters, otherwise it
    covers every character the user may see.

    Two database queries: the matching skill IDs (limited), then their characters.
    """
    if len(query) < SEARCH_MIN_LENGTH:
        return schema.SkillSearchResponse(query=query)

    audits = (
        SkillFarmAudit.objects.owned_by(user)
        if only_own
        else SkillFarmAudit.objects.visible_to(user)
    ).filter(active=True)
    skills = CharacterSkill.objects.filter(
        character__in=audits, eve_type__name__icontains=query
    )

    skill_ids = list(
        skills.values_list("eve_type_id", "eve_type__name")
        .distinct()
        .order_by("eve_type__name")[: SEARCH_MAX_SKILLS + 1]
    )
    truncated = len(skill_ids) > SEARCH_MAX_SKILLS
    skill_ids = skill_ids[:SEARCH_MAX_SKILLS]

    groups = {
        skill_id: schema.SkillSearchGroupSchema(skill_id=skill_id, skill_name=name)
        for skill_id, name in skill_ids
    }
    rows = (
        skills.filter(eve_type_id__in=groups.keys())
        .select_related(
            "character__character",
            "character__character__character_ownership__user__profile__main_character",
        )
        .order_by("-trained_skill_level", "character__character__character_name")
    )
    for row in rows:
        groups[row.eve_type_id].characters.append(_serialize_character(row))

    return schema.SkillSearchResponse(
        query=query, skills=list(groups.values()), truncated=truncated
    )


class ApiEndpoints:
    tags = ["Skills"]

    def __init__(self, api: NinjaAPI):
        @api.get(
            "skills/search/",
            response={
                HTTPStatus.OK: schema.SkillSearchResponse,
                HTTPStatus.FORBIDDEN: schema.ErrorSchema,
            },
            tags=self.tags,
            summary="Search skills by name and list the visible characters that have them",
        )
        def search_skill_characters(
            request: WSGIRequest,
            q: str = Query(..., min_length=SEARCH_MIN_LENGTH, max_length=100),
            only_own: bool = True,
        ):
            return search_skills(request.user, q.strip(), only_own=only_own)
