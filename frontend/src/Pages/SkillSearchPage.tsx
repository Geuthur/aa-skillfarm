// React
import React, { useMemo } from "react";

// Third Party
import { BaseSectionHeader, BaseTable, formatNumber, OwnerPortrait, useUserData } from "aa-geuthur-react";
import type { BaseColumnDef } from "aa-geuthur-react";
import { Search } from "lucide-react";
import { parseAsBoolean, useQueryState } from "nuqs";
import { Badge, Card, Form, InputGroup, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";

// AA Skillfarm
import { SKILL_SEARCH_MIN_LENGTH } from "@/Api/calls/skills";
import type { SkillCharacterSchema, UserData } from "@/Api/schema";
import { CopyButton } from "@/Components/General";
import { useDebouncedValue, useSkillSearch } from "@/Components/SkillSearch/Hooks";

// Styles
import styles from "@/Styles/modules/SkillSearchPage.module.css";

export const SkillSearchPage: React.FC = () => {
  const { t } = useTranslation();
  const [input, setInput] = useQueryState("q", { defaultValue: "" });
  const [showAll, setShowAll] = useQueryState("all", parseAsBoolean.withDefault(false));
  const { data: userData } = useUserData<UserData>();
  // Only users who may see more than their own characters get the switch
  const canSeeOthers = Boolean(userData?.user.is_admin || userData?.user.has_corp_access);
  const onlyOwn = !(canSeeOthers && showAll);
  const query = useDebouncedValue(input.trim());
  const isQueryLongEnough = query.length >= SKILL_SEARCH_MIN_LENGTH;

  const { data, isFetching, isError, error } = useSkillSearch(query, onlyOwn);
  const result = isQueryLongEnough ? data : undefined;
  const characterCount = result?.skills.reduce((sum, skill) => sum + skill.characters.length, 0) ?? 0;

  const columns = useMemo<BaseColumnDef<SkillCharacterSchema>[]>(
    () => [
      {
        id: "pilot",
        header: t("Pilot"),
        accessorFn: (row) => row.character_name,
        cell: ({ row }) => {
          const char = row.original;
          return (
            <div className="d-flex align-items-center gap-2">
              <OwnerPortrait src={char.portrait_url} alt={char.character_name} />
              <div>
                <div className="d-flex align-items-center gap-2 fw-bold">
                  <span>{char.character_name}</span>
                  <CopyButton text={char.character_name} />
                </div>
                <div className={styles["pilot-corp"]}>
                  {char.corporation_name} [{char.corporation_ticker}]
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "owner",
        header: t("Main Character"),
        accessorFn: (row) => row.owner_name ?? "",
        cell: ({ row }) => <span>{row.original.owner_name ?? "-"}</span>,
      },
      {
        id: "level",
        header: t("Level"),
        accessorFn: (row) => row.trained_level,
        cell: ({ row }) => {
          const char = row.original;
          return (
            <div className="d-flex align-items-center gap-2">
              <Badge bg={char.trained_level === 5 ? "success" : "secondary"}>
                {t("Level {{level}}", { level: char.trained_level })}
              </Badge>
              {char.active_level < char.trained_level && (
                <span className={styles["muted-text"]}>
                  {t("Active level {{level}}", { level: char.active_level })}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "skillpoints",
        header: t("SP"),
        accessorFn: (row) => row.skillpoints,
        cell: ({ row }) => <span>{formatNumber(row.original.skillpoints)} SP</span>,
      },
    ],
    [t],
  );

  return (
    <Card className="border-0 bg-transparent">
      <BaseSectionHeader name={t("Skill Search")}>
        {result && result.skills.length > 0 && (
          <Badge bg="secondary" className="px-3 py-2">
            {result.skills.length} {t("Skills")} · {characterCount} {t("Characters")}
          </Badge>
        )}
      </BaseSectionHeader>

      <Card className="mt-3 rounded">
        <Card.Body className="p-3">
          <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
          <div className={styles["search-box"]}>
            <InputGroup>
              <InputGroup.Text className="bg-dark border-secondary text-secondary">
                {isFetching ? <Spinner animation="border" size="sm" /> : <Search size={16} />}
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder={t("Search a skill, e.g. Dreadnought…")}
                aria-label={t("Skill name")}
                value={input}
                onChange={(e) => setInput(e.target.value || null)}
                className="bg-dark text-light border-secondary"
              />
            </InputGroup>
          </div>
          {canSeeOthers && (
            <Form.Check
              type="switch"
              id="skill-search-only-own"
              label={t("Only my characters")}
              checked={onlyOwn}
              onChange={(e) => setShowAll(e.target.checked ? null : true)}
            />
          )}
          </div>

          {!isQueryLongEnough && (
            <div className={`${styles["muted-text"]} text-center py-5`}>
              <Search size={48} className="mb-3 opacity-50" />
              <p className="mb-0">
                {t("Enter at least {{min}} letters of a skill to see which of your characters have it and at which level.", {
                  min: SKILL_SEARCH_MIN_LENGTH,
                })}
              </p>
            </div>
          )}

          {isQueryLongEnough && isError && (
            <div className={`${styles["muted-text"]} text-center py-5`}>{error?.message}</div>
          )}

          {result && result.skills.length === 0 && (
            <div className={`${styles["muted-text"]} text-center py-5`}>
              {t("None of your characters has a skill with this name.")}
            </div>
          )}

          {result?.truncated && (
            <div className={`${styles["muted-text"]} mb-3`}>
              {t("Only the first {{shown}} matching skills are shown. Refine the search to see others.", {
                shown: result.skills.length,
              })}
            </div>
          )}

          {result?.skills.map((skill) => (
            <section key={skill.skill_id} className="mb-4">
              <h6 className={`${styles["section-title"]} text-uppercase`}>
                {skill.skill_name} ({skill.characters.length})
              </h6>
              <BaseTable
                data={skill.characters}
                columns={columns}
                itemLabel={t("Characters")}
                exportFileName={`SkillSearch-${skill.skill_name}`}
                pageSizeOptions={[10, 25, 50, 100]}
                initialState={{ pagination: { pageSize: 10 } }}
              />
            </section>
          ))}
        </Card.Body>
      </Card>
    </Card>
  );
};

export default SkillSearchPage;
