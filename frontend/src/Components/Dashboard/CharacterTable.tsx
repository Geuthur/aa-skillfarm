// React
import React, { useMemo } from "react";

// Third Party
import { BaseTable, OwnerPortrait, renderTooltip } from "aa-geuthur-react";
import type { BaseColumnDef } from "aa-geuthur-react";
import { Check, Eye, PauseCircle, Settings } from "lucide-react";
import { Button, Card } from "react-bootstrap";
import { useTranslation } from "react-i18next";

// AA Skillfarm
import type { CharacterSummarySchema } from "@/Api/schema";
import { ExtractionBadge } from "@/Components/Dashboard/ExtractionBadge";
import { SyncStatusBadge } from "@/Components/Dashboard/SyncStatusBadge";
import { TrainingProgressBar } from "@/Components/Dashboard/TrainingProgressBar";
import { CopyButton } from "@/Components/General";

// Styles
import styles from "@/Styles/modules/CharacterTable.module.css";

interface CharacterTableProps {
  characters: CharacterSummarySchema[];
  onViewQueue: (characterId: number) => void;
  onOpenSetup: (characterId: number) => void;
  onAcknowledgeExtractions: (characterId: number) => void;
  onAcknowledgePaused: (characterId: number) => void;
  /** Show the write actions (acknowledge, skill setup). False for characters the user may only see. */
  canManage?: boolean;
}

export const CharacterTable: React.FC<CharacterTableProps> = ({
  characters,
  onViewQueue,
  onOpenSetup,
  onAcknowledgeExtractions,
  onAcknowledgePaused,
  canManage = true,
}) => {
  const { t } = useTranslation();

  const columns = useMemo<BaseColumnDef<CharacterSummarySchema>[]>(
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
                <div className="d-flex align-items-center gap-2">
                  <span
                    className={`${styles["pilot-name"]} fw-bold`}
                    onClick={() => onViewQueue(char.character_id)}
                  >
                    {char.character_name}
                  </span>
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
        id: "training_queue",
        header: t("Training Queue"),
        accessorFn: (row) => row.current_training_skill ?? "",
        cell: ({ row }) => {
          const char = row.original;
          // The table ignores meta.className, so the min-width sits on the cell content
          return (
            <div className={styles["col-queue"]}>
              <TrainingProgressBar
                isTraining={char.is_training}
                currentSkill={char.current_training_skill}
                trainingStartDate={char.training_start_date}
                trainingFinishDate={char.training_finish_date}
                queueFinishDate={char.queue_finish_date}
                queuePausedAcknowledged={char.queue_paused_acknowledged}
                progressPercent={char.progress_percent}
              />
            </div>
          );
        },
      },
      {
        id: "extractions",
        header: t("Extractions"),
        accessorFn: (row) => row.extractions_ready_count,
        cell: ({ row }) => {
          const char = row.original;
          // The table ignores meta.className, so the min-width sits on the cell content
          return (
            <div className={styles["col-extractions"]}>
              <ExtractionBadge
                readyCount={char.extractions_ready_count}
                isAcknowledged={char.extraction_acknowledged}
                acknowledgedAt={char.extraction_acknowledged_at}
              />
            </div>
          );
        },
      },
      {
        id: "total_sp",
        header: t("Total SP"),
        accessorFn: (row) => row.total_sp,
        cell: ({ row }) => (
          <span className={`${styles["total-sp"]} fw-semibold`}>
            {(row.original.total_sp / 1_000_000).toFixed(2)}M
          </span>
        ),
      },
      {
        id: "last_sync",
        header: t("Last sync"),
        accessorFn: (row) => row.last_update ?? "",
        cell: ({ row }) => {
          const char = row.original;
          const status = char.update_status;
          const isError = status === "error";
          const isTokenError = status === "token_error";
          const isOk = status === "ok";

          return (
            <div className="d-flex flex-column gap-1">
              <span className={styles["last-sync"]}>
                {char.last_update ? char.last_update.slice(5) : t("Pending")}
              </span>
              <div>
                {isError && <SyncStatusBadge variant="danger" label={t("Sync Error")} pulse />}
                {isTokenError && <SyncStatusBadge variant="warning" label={t("Token Error")} pulse />}
                {isOk && <SyncStatusBadge variant="success" label={t("OK")} />}
                {!status && <SyncStatusBadge variant="secondary" label={t("Pending")} dot={false} />}
              </div>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: t("Actions"),
        enableSorting: false,
        meta: { className: styles["col-actions"], align: "right" },
        cell: ({ row }) => {
          const char = row.original;
          const hasPendingExtractions =
            char.extractions_ready_count > 0 && !char.extraction_acknowledged;
          const hasUnacknowledgedPaused =
            !char.is_training && !char.queue_paused_acknowledged;

          return (
            <div className="text-end">
              <div className="d-inline-flex align-items-center gap-1">
                {/* Acknowledge Extraction action */}
                {canManage && hasPendingExtractions &&
                  renderTooltip(
                    t("Mark extractions as reviewed"),
                    <Button variant="warning" size="sm"
                      onClick={() => onAcknowledgeExtractions(char.character_id)}
                    >
                      <Check size={14} />
                      <span>{t("Acknowledge")}</span>
                    </Button>,
                  )}

                {/* Acknowledge Paused queue */}
                {canManage && hasUnacknowledgedPaused &&
                  renderTooltip(
                    t("Acknowledge paused training"),
                    <Button variant="secondary" size="sm"
                      onClick={() => onAcknowledgePaused(char.character_id)}
                    >
                      <PauseCircle size={14} />
                      <span>{t("Acknowledge Idle")}</span>
                    </Button>,
                  )}

                {/* View Queue */}
                {renderTooltip(
                  t("Inspect Skill Queue"),
                  <Button variant="secondary" size="sm"
                    onClick={() => onViewQueue(char.character_id)}
                  >
                    <Eye size={14} />
                  </Button>,
                )}

                {/* Skill Setup */}
                {canManage && renderTooltip(
                  t("Configure Farm Skillset"),
                  <Button variant="secondary" size="sm"
                    onClick={() => onOpenSetup(char.character_id)}
                  >
                    <Settings size={14} />
                  </Button>,
                )}
              </div>
            </div>
          );
        },
      },
    ],
    [
      t,
      onViewQueue,
      onOpenSetup,
      onAcknowledgeExtractions,
      onAcknowledgePaused,
      canManage,
    ],
  );

  if (characters.length === 0) {
    return (
      <Card>
        <Card.Body className={`${styles["empty-state"]} text-center`}>
          <h4 className={`${styles["empty-title"]} mb-2`}>{t("No characters found")}</h4>
          <p className={`${styles["empty-text"]} m-0`}>
            {t("Try clearing your filters or adding new characters to Skillfarm.")}
          </p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <BaseTable
      data={characters}
      columns={columns}
      variant="default"
      itemLabel={t("Characters")}
      pageSizeOptions={[10, 25, 50, 100]}
      initialState={{
        pagination: { pageSize: 25 },
        sorting: [{ id: "pilot", desc: false }],
      }}
      getRowClassName={(row) =>
        row.original.is_training
          ? "sf-card-active"
          : row.original.queue_paused_acknowledged
            ? "sf-card-idle-acknowledged"
            : "sf-card-idle"
      }
    />
  );
};
