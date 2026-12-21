# Standard Library
from http import HTTPStatus
from unittest.mock import patch

# Django
from django.urls import reverse

# Alliance Auth (External Libs)
from evesde_factory.allianceauth import EveCharacterFactory, EveCorporationInfoFactory
from evesde_factory.eve_sde import ItemTypeFactory

# AA Skillfarm
from skillfarm.tests import AuthTestCase
from skillfarm.tests.testdata.skillfarm import (
    CharacterSkillFactory,
    SkillFarmAuditFactory,
    UserMainFactory,
)

API_URL = "skillfarm:api"


class TestSkillSearchApi(AuthTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.url = reverse(f"{API_URL}:search_skill_characters")
        cls.corp = EveCorporationInfoFactory()
        cls.no_permission_user = UserMainFactory(permissions__=[])
        cls.audit = SkillFarmAuditFactory(user=cls.user)
        cls.cybernetics = ItemTypeFactory(name="Cybernetics", group__category__id=16)
        cls.dread_amarr = ItemTypeFactory(
            name="Amarr Dreadnought", group__category__id=16
        )
        cls.dread_minmatar = ItemTypeFactory(
            name="Minmatar Dreadnought", group__category__id=16
        )
        CharacterSkillFactory(
            character=cls.audit,
            eve_type=cls.cybernetics,
            trained_skill_level=5,
            active_skill_level=5,
            skillpoints_in_skill=256_000,
        )
        CharacterSkillFactory(
            character=cls.audit,
            eve_type=cls.dread_minmatar,
            trained_skill_level=3,
            active_skill_level=3,
        )
        # A character of another user in another corporation
        cls.stranger = UserMainFactory()
        cls.stranger_audit = SkillFarmAuditFactory(user=cls.stranger)
        CharacterSkillFactory(
            character=cls.stranger_audit,
            eve_type=cls.dread_amarr,
            trained_skill_level=2,
            active_skill_level=2,
        )
        CharacterSkillFactory(
            character=cls.stranger_audit,
            eve_type=cls.cybernetics,
            trained_skill_level=4,
            active_skill_level=4,
        )

    def test_search_should_return_own_characters_with_level(self):
        # Test Data
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(self.url, {"q": "cyber"})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        data = response.json()
        self.assertEqual(data["query"], "cyber")
        self.assertFalse(data["truncated"])
        self.assertEqual(len(data["skills"]), 1)
        group = data["skills"][0]
        self.assertEqual(group["skill_name"], "Cybernetics")
        self.assertEqual(len(group["characters"]), 1)
        character = group["characters"][0]
        self.assertEqual(character["character_id"], self.audit.character.character_id)
        self.assertEqual(character["trained_level"], 5)
        self.assertEqual(character["skillpoints"], 256_000)
        self.assertEqual(
            character["owner_name"], self.user.profile.main_character.character_name
        )

    def test_search_should_group_all_matching_skills(self):
        # Test Data
        admin_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.admin_access"]
        )
        self.client.force_login(admin_user)

        # Test Action
        response = self.client.get(self.url, {"q": "dread", "only_own": False})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(
            [group["skill_name"] for group in response.json()["skills"]],
            ["Amarr Dreadnought", "Minmatar Dreadnought"],
        )

    def test_search_as_admin_should_sort_characters_by_level(self):
        # Test Data
        admin_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.admin_access"]
        )
        self.client.force_login(admin_user)

        # Test Action
        response = self.client.get(self.url, {"q": "Cybernetics", "only_own": False})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        characters = response.json()["skills"][0]["characters"]
        self.assertEqual([char["trained_level"] for char in characters], [5, 4])

    def test_search_as_corp_user_should_include_corp_mates(self):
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
            eve_type=self.dread_amarr,
            trained_skill_level=1,
            active_skill_level=1,
        )
        self.client.force_login(corp_user)

        # Test Action
        response = self.client.get(self.url, {"q": "dread", "only_own": False})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        groups = response.json()["skills"]
        self.assertEqual(
            [group["skill_name"] for group in groups], ["Amarr Dreadnought"]
        )
        self.assertEqual(
            [char["character_id"] for char in groups[0]["characters"]],
            [colleague_audit.character.character_id],
        )

    def test_search_as_admin_should_only_return_own_characters_by_default(self):
        # Test Data
        admin_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.admin_access"]
        )
        admin_audit = SkillFarmAuditFactory(user=admin_user)
        CharacterSkillFactory(
            character=admin_audit,
            eve_type=self.cybernetics,
            trained_skill_level=1,
            active_skill_level=1,
        )
        self.client.force_login(admin_user)

        # Test Action
        response = self.client.get(self.url, {"q": "cyber"})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        characters = response.json()["skills"][0]["characters"]
        self.assertEqual(
            [char["character_id"] for char in characters],
            [admin_audit.character.character_id],
        )

    def test_search_should_skip_inactive_characters(self):
        # Test Data
        user = UserMainFactory()
        audit = SkillFarmAuditFactory(user=user, active=False)
        CharacterSkillFactory(character=audit, eve_type=self.cybernetics)
        self.client.force_login(user)

        # Test Action
        response = self.client.get(self.url, {"q": "cyber"})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(response.json()["skills"], [])

    def test_search_should_not_return_skills_of_foreign_characters(self):
        # Test Data
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(self.url, {"q": "Amarr"})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(response.json()["skills"], [])

    @patch("skillfarm.api.skills.SEARCH_MAX_SKILLS", 1)
    def test_search_should_limit_the_number_of_skills(self):
        # Test Data
        admin_user = UserMainFactory(
            permissions__=["skillfarm.basic_access", "skillfarm.admin_access"]
        )
        self.client.force_login(admin_user)

        # Test Action
        response = self.client.get(self.url, {"q": "dread", "only_own": False})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        data = response.json()
        self.assertTrue(data["truncated"])
        self.assertEqual(
            [group["skill_name"] for group in data["skills"]], ["Amarr Dreadnought"]
        )

    def test_search_with_short_query_should_be_rejected(self):
        # Test Data
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(self.url, {"q": "cy"})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.UNPROCESSABLE_ENTITY)

    def test_search_with_short_query_after_trimming_should_return_nothing(self):
        # Test Data
        self.client.force_login(self.user)

        # Test Action
        response = self.client.get(self.url, {"q": "  cy  "})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.OK)
        self.assertEqual(response.json()["skills"], [])

    def test_search_without_permission_should_return_forbidden(self):
        # Test Data
        self.client.force_login(self.no_permission_user)

        # Test Action
        response = self.client.get(self.url, {"q": "cyber"})

        # Expected Result
        self.assertEqual(response.status_code, HTTPStatus.FORBIDDEN)
