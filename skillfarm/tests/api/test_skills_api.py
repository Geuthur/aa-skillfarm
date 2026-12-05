# Standard Library
from http import HTTPStatus

# Third Party
from evesde_factory.allianceauth import EveCharacterFactory, EveCorporationInfoFactory
from evesde_factory.eve_sde import ItemTypeFactory

# Django
from django.urls import reverse

# AA Skillfarm
from skillfarm.tests import AuthTestCase
from skillfarm.tests.testdata.skillfarm import (
    CharacterSkillFactory,
    SkillFarmAuditFactory,
    UserMainFactory,
)

API_URL = "skillfarm:api"


class TestSkillsApiEndpoints(AuthTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.corp = EveCorporationInfoFactory()
        cls.no_permission_user = UserMainFactory(permissions__=[])
        cls.audit = SkillFarmAuditFactory(user=cls.user)
        cls.cybernetics = ItemTypeFactory(name="Cybernetics", group__category__id=16)
        cls.gunnery = ItemTypeFactory(name="Gunnery", group__category__id=16)
        CharacterSkillFactory(
            character=cls.audit,
            eve_type=cls.cybernetics,
            trained_skill_level=5,
            active_skill_level=5,
            skillpoints_in_skill=256_000,
        )
        # A character of another user in another corporation
        cls.stranger = UserMainFactory()
        cls.stranger_audit = SkillFarmAuditFactory(user=cls.stranger)
        CharacterSkillFactory(
            character=cls.stranger_audit,
            eve_type=cls.gunnery,
            trained_skill_level=3,
            active_skill_level=3,
        )
        CharacterSkillFactory(
            character=cls.stranger_audit,
            eve_type=cls.cybernetics,
            trained_skill_level=4,
            active_skill_level=4,
        )

    def test_list_skills_should_return_skills_of_own_characters(self):
        # Test Data
        url = reverse(f"{API_URL}:list_skills")
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(
            response.json(),
            [{"skill_id": self.cybernetics.id, "skill_name": "Cybernetics"}],
        )

    def test_list_skills_as_admin_should_return_skills_of_all_characters(self):
        # Test Data
        admin_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.admin_access"]
        )
        url = reverse(f"{API_URL}:list_skills")
        self.client.force_login(admin_user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(
            [skill["skill_name"] for skill in response.json()],
            ["Cybernetics", "Gunnery"],
        )

    def test_list_skills_without_permission_should_return_forbidden(self):
        # Test Data
        url = reverse(f"{API_URL}:list_skills")
        self.client.force_login(self.no_permission_user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.FORBIDDEN)

    def test_list_skill_characters_should_return_own_characters_with_level(self):
        # Test Data
        url = reverse(
            f"{API_URL}:list_skill_characters",
            kwargs={"skill_id": self.cybernetics.id},
        )
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        data = response.json()
        self.assertEqual(data["skill"]["skill_name"], "Cybernetics")
        self.assertEqual(len(data["characters"]), 1)
        character = data["characters"][0]
        self.assertEqual(character["character_id"], self.audit.character.character_id)
        self.assertEqual(character["trained_level"], 5)
        self.assertEqual(character["active_level"], 5)
        self.assertEqual(character["skillpoints"], 256_000)
        self.assertEqual(
            character["owner_name"],
            self.user.profile.main_character.character_name,
        )

    def test_list_skill_characters_as_admin_should_sort_by_level(self):
        # Test Data
        admin_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.admin_access"]
        )
        url = reverse(
            f"{API_URL}:list_skill_characters",
            kwargs={"skill_id": self.cybernetics.id},
        )
        self.client.force_login(admin_user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        levels = [char["trained_level"] for char in response.json()["characters"]]
        self.assertEqual(levels, [5, 4])

    def test_list_skill_characters_as_corp_user_should_include_corp_mates(self):
        # Test Data
        corp_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.corp_access"],
            main_character__character=EveCharacterFactory(corporation=self.corp),
        )
        colleague = UserMainFactory(
            main_character__character=EveCharacterFactory(corporation=self.corp)
        )
        colleague_audit = SkillFarmAuditFactory(user=colleague)
        CharacterSkillFactory(
            character=colleague_audit,
            eve_type=self.gunnery,
            trained_skill_level=2,
            active_skill_level=2,
        )
        url = reverse(
            f"{API_URL}:list_skill_characters",
            kwargs={"skill_id": self.gunnery.id},
        )
        self.client.force_login(corp_user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(
            [char["character_id"] for char in response.json()["characters"]],
            [colleague_audit.character.character_id],
        )

    def test_list_skill_characters_should_skip_inactive_characters(self):
        # Test Data
        user = UserMainFactory()
        audit = SkillFarmAuditFactory(user=user, active=False)
        CharacterSkillFactory(character=audit, eve_type=self.cybernetics)
        url = reverse(
            f"{API_URL}:list_skill_characters",
            kwargs={"skill_id": self.cybernetics.id},
        )
        self.client.force_login(user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.NOT_FOUND)

    def test_list_skill_characters_of_foreign_skill_should_return_not_found(self):
        # Test Data
        url = reverse(
            f"{API_URL}:list_skill_characters",
            kwargs={"skill_id": self.gunnery.id},
        )
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.NOT_FOUND)
        self.assertIn("error", response.json())

    def test_list_skill_characters_without_permission_should_return_forbidden(self):
        # Test Data
        url = reverse(
            f"{API_URL}:list_skill_characters",
            kwargs={"skill_id": self.cybernetics.id},
        )
        self.client.force_login(self.no_permission_user)

        # Test Action
        response = self.client.get(url)

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.FORBIDDEN)
