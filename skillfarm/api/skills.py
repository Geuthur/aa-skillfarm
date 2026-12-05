"""Skill search API endpoints: which visible characters have a skill."""

# Standard Library
from http import HTTPStatus

# Third Party
from ninja import NinjaAPI

# Django
from django.core.handlers.wsgi import WSGIRequest
from django.utils.translation import gettext as _

# AA Skillfarm
from skillfarm.api import schema
from skillfarm.helpers.eveonline import get_character_portrait_url
from skillfarm.models.skillfarmaudit import CharacterSkill, SkillFarmAudit


def _visible_skills(request: WSGIRequest):
    """Skills of the active characters the user may see."""
    audits = SkillFarmAudit.objects.visible_to(request.user).filter(active=True)
    return CharacterSkill.objects.filter(character__in=audits)


def _owner_name(character) -> str | None:
    """Name of the main character of the user who owns the character."""
    ownership = getattr(character, "character_ownership", None)
    if ownership is None:
        return None
    main = getattr(ownership.user.profile, "main_character", None)
    return main.character_name if main else None


class ApiEndpoints:
    tags = ["Skills"]

    def __init__(self, api: NinjaAPI):
        @api.get(
            "skills/",
            response={
                HTTPStatus.OK: list[schema.SkillOptionSchema],
                HTTPStatus.FORBIDDEN: schema.ErrorSchema,
            },
            tags=self.tags,
            summary="List the skills of the characters the user may see",
        )
        def list_skills(request: WSGIRequest):
            rows = (
                _visible_skills(request)
                .values_list("eve_type_id", "eve_type__name")
                .distinct()
                .order_by("eve_type__name")
            )
            return [
                schema.SkillOptionSchema(skill_id=skill_id, skill_name=name)
                for skill_id, name in rows
            ]

        @api.get(
            "skills/{int:skill_id}/characters/",
            response={
                HTTPStatus.OK: schema.SkillCharactersResponse,
                HTTPStatus.FORBIDDEN: schema.ErrorSchema,
                HTTPStatus.NOT_FOUND: schema.ErrorSchema,
            },
            tags=self.tags,
            summary="List the visible characters that have a skill, with level",
        )
        def list_skill_characters(request: WSGIRequest, skill_id: int):
            skills = list(
                _visible_skills(request)
                .filter(eve_type_id=skill_id)
                .select_related(
                    "eve_type",
                    "character__character",
                    "character__character__character_ownership__user__profile__main_character",
                )
                .order_by(
                    "-trained_skill_level", "character__character__character_name"
                )
            )
            if not skills:
                return HTTPStatus.NOT_FOUND, {
                    "error": _("No visible character has this skill")
                }

            characters = []
            for skill in skills:
                char = skill.character.character
                characters.append(
                    schema.SkillCharacterSchema(
                        character_id=char.character_id,
                        character_name=char.character_name,
                        corporation_name=char.corporation_name or "",
                        corporation_ticker=char.corporation_ticker or "",
                        portrait_url=get_character_portrait_url(
                            char.character_id, size=64
                        ),
                        owner_name=_owner_name(char),
                        active_level=skill.active_skill_level,
                        trained_level=skill.trained_skill_level,
                        skillpoints=skill.skillpoints_in_skill,
                    )
                )

            return schema.SkillCharactersResponse(
                skill=schema.SkillOptionSchema(
                    skill_id=skills[0].eve_type.id, skill_name=skills[0].eve_type.name
                ),
                characters=characters,
            )
