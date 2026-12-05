// React
import React, { useMemo, useState } from "react";

// Third Party
import { BaseSectionHeader, BaseTable, formatNumber, OwnerPortrait } from "aa-geuthur-react";
import type { BaseColumnDef } from "aa-geuthur-react";
import { Search } from "lucide-react";
import { parseAsInteger, useQueryState } from "nuqs";
import { Badge, Card, Form, InputGroup, ListGroup, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";

// AA Skillfarm
import type { SkillCharacterSchema, SkillOptionSchema } from "@/Api/schema";
import { CopyButton } from "@/Components/General";
import { useSkillCharacters, useSkills } from "@/Components/SkillSearch/Hooks";

// Styles
import styles from "@/Styles/modules/SkillSearchPage.module.css";

const MAX_SUGGESTIONS = 10;

export const SkillSearchPage: React.FC = () => {
  const { t } = useTranslation();
  const [skillId, setSkillId] = useQueryState("skill", parseAsInteger);
  const [input, setInput] = useState("");

  const { data: skills, isLoading: skillsLoading } = useSkills();
  const { data, isLoading, isError, error } = useSkillCharacters(skillId);

  const selectedSkill = useMemo(
    () => skills?.find((skill) => skill.skill_id === skillId) ?? null,
    [skills, skillId],
  );

  const suggestions = useMemo(() => {
    const query = input.trim().toLowerCase();
    if (!skills || !query) return [];
    if (selectedSkill && selectedSkill.skill_name.toLowerCase() === query) return [];
    return skills
      .filter((skill) => skill.skill_name.toLowerCase().includes(query))
      .slice(0, MAX_SUGGESTIONS);
  }, [skills, input, selectedSkill]);

  const selectSkill = (skill: SkillOptionSchema) => {
    setInput(skill.skill_name);
    setSkillId(skill.skill_id);
  };

  const handleInput = (value: string) => {
    setInput(value);
    const exact = skills?.find((skill) => skill.skill_name.toLowerCase() === value.trim().toLowerCase());
    if (exact) setSkillId(exact.skill_id);
  };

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
        {data && (
          <Badge bg="secondary" className="px-3 py-2">
            {data.characters.length} {t("Characters")}
          </Badge>
        )}
      </BaseSectionHeader>

      <Card className="mt-3 rounded">
        <Card.Body className="p-3">
          <div className={`${styles["search-box"]} position-relative mb-4`}>
            <InputGroup>
              <InputGroup.Text className="bg-dark border-secondary text-secondary">
                {skillsLoading ? <Spinner animation="border" size="sm" /> : <Search size={16} />}
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder={t("Search a skill, e.g. Cybernetics…")}
                aria-label={t("Skill name")}
                value={input}
                onChange={(e) => handleInput(e.target.value)}
                className="bg-dark text-light border-secondary"
              />
            </InputGroup>
            {suggestions.length > 0 && (
              <ListGroup className={`${styles["suggestions"]} position-absolute w-100 shadow`}>
                {suggestions.map((skill) => (
                  <ListGroup.Item key={skill.skill_id} action onClick={() => selectSkill(skill)}>
                    {skill.skill_name}
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
            {input.trim() && !skillsLoading && suggestions.length === 0 && !selectedSkill && (
              <div className={`${styles["muted-text"]} mt-2`}>
                {t("None of your visible characters has a skill with this name.")}
              </div>
            )}
          </div>

          {skillId === null && (
            <div className={`${styles["muted-text"]} text-center py-5`}>
              <Search size={48} className="mb-3 opacity-50" />
              <p className="mb-0">
                {t("Enter a skill to see which of your visible characters have it and at which level.")}
              </p>
            </div>
          )}

          {skillId !== null && isLoading && (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
            </div>
          )}

          {skillId !== null && isError && (
            <div className={`${styles["muted-text"]} text-center py-5`}>{error?.message}</div>
          )}

          {data && (
            <>
              <h6 className={`${styles["section-title"]} text-uppercase`}>
                {data.skill.skill_name}
              </h6>
              <BaseTable
                data={data.characters}
                columns={columns}
                itemLabel={t("Characters")}
                exportFileName="SkillSearch"
                pageSizeOptions={[10, 25, 50, 100]}
                initialState={{ pagination: { pageSize: 25 } }}
              />
            </>
          )}
        </Card.Body>
      </Card>
    </Card>
  );
};

export default SkillSearchPage;
